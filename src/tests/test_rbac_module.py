from __future__ import annotations


BASE = "/api/v1/rbac"


def test_rbac_health(client):
    response = client.get(f"{BASE}/health")
    assert response.status_code == 200
    assert response.json()["data"]["module"] == "rbac"


def test_rbac_me_for_platform_and_institution_admin(client, h):
    platform = client.get(f"{BASE}/me", headers=h(1))
    assert platform.status_code == 200
    assert len(platform.json()["data"]["permissions"]) == 19
    institution = client.get(f"{BASE}/me", headers=h(3))
    assert institution.status_code == 200
    assert len(institution.json()["data"]["permissions"]) == 12
    learner = client.get(f"{BASE}/me", headers=h(14))
    assert learner.status_code == 200
    assert learner.json()["data"]["permissions"] == []
    assert learner.json()["data"]["isLearner"] is True


def test_rbac_permissions_catalog_is_cropped(client, h):
    platform = client.get(f"{BASE}/permissions", headers=h(1))
    assert platform.status_code == 200
    assert len(platform.json()["data"]) == 31
    institution = client.get(f"{BASE}/permissions", headers=h(3))
    assert len(institution.json()["data"]) == 12
    campus = client.get(f"{BASE}/permissions", headers=h(4))
    assert campus.status_code == 403
    assert campus.json()["code"] == "PERMISSION_DENIED"


def test_rbac_roles_and_matrix(client, h):
    roles = client.get(f"{BASE}/roles", headers=h(3))
    assert roles.status_code == 200
    assert len(roles.json()["data"]) == 9
    matrix = client.get(f"{BASE}/matrix", headers=h(1), params={"institutionId": 2})
    assert matrix.status_code == 200
    data = matrix.json()["data"]
    assert data["institutionId"] == 2
    assert len(data["roles"]) == 8
    assert len(data["permissions"]) == 31
    institution_admin = next(role for role in data["roles"] if role["roleCode"] == "institution_admin")
    assert "user:account:create" in institution_admin["permissionCodes"]


def test_rbac_user_permissions_and_scope(client, h):
    self_admin = client.get(f"{BASE}/users/3/permissions", headers=h(3))
    assert self_admin.status_code == 200
    assert len(self_admin.json()["data"]["permissions"]) == 12
    teacher = client.get(f"{BASE}/users/6/permissions", headers=h(3))
    assert teacher.status_code == 200
    assert teacher.json()["data"]["permissions"] == []
    campus_cross_scope = client.get(f"{BASE}/users/3/permissions", headers=h(4))
    assert campus_cross_scope.status_code == 403
    assert campus_cross_scope.json()["code"] == "DATA_SCOPE_DENIED"


def test_rbac_check_allowed_denied_and_disabled(client, h):
    allowed = client.post(
        f"{BASE}/check",
        headers=h(3),
        json={"targetUserId": 3, "permissionCode": "user:account:create"},
    )
    assert allowed.status_code == 200
    assert allowed.json()["data"]["allowed"] is True
    assert allowed.json()["data"]["grantingRoles"][0]["roleCode"] == "institution_admin"

    denied = client.post(
        f"{BASE}/check",
        headers=h(3),
        json={"targetUserId": 6, "permissionCode": "user:account:create"},
    )
    assert denied.status_code == 200
    assert denied.json()["data"]["allowed"] is False
    assert denied.json()["data"]["reason"] == "NO_PERMISSION"

    disabled = client.post(
        f"{BASE}/check",
        headers=h(1),
        json={"targetUserId": 15, "permissionCode": "user:account:read"},
    )
    assert disabled.status_code == 200
    assert disabled.json()["data"]["reason"] == "ACCOUNT_DISABLED"

    unknown = client.post(
        f"{BASE}/check",
        headers=h(3),
        json={"targetUserId": 3, "permissionCode": "not:a:permission"},
    )
    assert unknown.status_code == 404
    assert unknown.json()["code"] == "PERMISSION_NOT_FOUND"


def test_rbac_check_learner_with_platform_admin(client, h):
    response = client.post(
        f"{BASE}/check",
        headers=h(1),
        json={"targetUserId": 14, "permissionCode": "user:account:read"},
    )
    assert response.status_code == 200
    assert response.json()["data"]["allowed"] is False
    assert response.json()["data"]["permissions"] == []


def test_rbac_assign_roles_and_resolve(client, h):
    payload = {
        "roles": [{"roleCode": "class_teacher", "dataScopeType": "campus", "scopeNodeId": 1, "primary": True}]
    }
    response = client.put(f"{BASE}/users/6/roles", headers=h(3), json=payload)
    assert response.status_code == 200
    assert response.json()["data"]["roles"][0]["roleCode"] == "class_teacher"
    assert set(response.json()["data"]["permissions"]) == {"user:account:read", "role:definition:read"}


def test_rbac_assignment_blocks_escalation_and_last_admin(client, h):
    escalation = client.put(
        f"{BASE}/users/6/roles",
        headers=h(3),
        json={"roles": [{"roleCode": "institution_admin", "dataScopeType": "institution", "scopeNodeId": 1, "primary": True}]},
    )
    assert escalation.status_code == 403
    assert escalation.json()["code"] == "ROLE_SCOPE_EXCEEDED"

    last_admin = client.put(
        f"{BASE}/users/3/roles",
        headers=h(1),
        json={"roles": [{"roleCode": "class_teacher", "dataScopeType": "campus", "scopeNodeId": 1, "primary": True}]},
    )
    assert last_admin.status_code == 403
    assert last_admin.json()["code"] == "LAST_ADMIN_PROTECTED"


def test_rbac_context_endpoint(client, h):
    response = client.get(f"{BASE}/context", headers=h(1))
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["platformScope"] is True
    assert len(data["permissions"]) == 19
