from __future__ import annotations


def test_list_institution_and_platform_roles(client, h):
    institution_roles = client.get("/api/v1/institutions/1/roles", headers=h(3))
    assert institution_roles.status_code == 200
    assert len(institution_roles.json()["data"]) == 9
    platform_roles = client.get("/api/v1/platform/roles", headers=h(1))
    assert platform_roles.status_code == 200
    assert len(platform_roles.json()["data"]) == 2


def test_create_custom_role_and_reject_reserved_permission(client, h):
    body = {
        "roleCode": "custom_test",
        "roleName": "测试角色",
        "roleCategory": "academic",
        "dataScopeType": "campus",
        "permissionCodes": ["user:account:read"],
        "description": "测试用角色",
    }
    created = client.post("/api/v1/institutions/1/roles", headers=h(3), json=body)
    assert created.status_code == 200
    assert created.json()["data"]["roleCode"] == "custom_test"
    assert created.json()["data"]["builtIn"] is False

    reserved = client.post(
        "/api/v1/institutions/1/roles",
        headers=h(3),
        json={**body, "roleCode": "reserved_test", "permissionCodes": ["platform:institution:manage"]},
    )
    assert reserved.status_code == 422
    assert reserved.json()["code"] == "RESERVED_PERMISSION_NOT_ASSIGNABLE"


def test_create_role_rejects_permissions_outside_actor(client, h):
    response = client.post(
        "/api/v1/institutions/1/roles",
        headers=h(3),
        json={
            "roleCode": "escalation_test",
            "roleName": "越权角色",
            "dataScopeType": "campus",
            "permissionCodes": ["platform:user:create"],
        },
    )
    assert response.status_code == 403
    assert response.json()["code"] == "ROLE_SCOPE_EXCEEDED"


def test_builtin_role_cannot_be_modified_or_deleted(client, h):
    patch = client.patch(
        "/api/v1/institutions/1/roles/101",
        headers=h(3),
        json={"permissionCodes": ["user:account:read"]},
    )
    assert patch.status_code == 409
    assert patch.json()["code"] == "ROLE_BUILT_IN"
    delete = client.delete("/api/v1/institutions/1/roles/101", headers=h(3))
    assert delete.status_code == 409
    assert delete.json()["code"] == "ROLE_BUILT_IN"


def test_role_in_use_cannot_be_deleted(client, h):
    response = client.delete("/api/v1/institutions/1/roles/109", headers=h(3))
    assert response.status_code == 409
    assert response.json()["code"] == "ROLE_IN_USE"


def test_set_role_permissions(client, h):
    response = client.put(
        "/api/v1/institutions/1/roles/109/permissions",
        headers=h(3),
        json={"permissionCodes": ["user:account:read", "role:definition:read"]},
    )
    assert response.status_code == 200
    assert set(response.json()["data"]["permissionCodes"]) == {"user:account:read", "role:definition:read"}


def test_campus_admin_cannot_manage_roles(client, h):
    response = client.post(
        "/api/v1/institutions/1/roles",
        headers=h(4),
        json={"roleCode": "nope", "roleName": "无权限", "dataScopeType": "campus", "permissionCodes": ["user:account:read"]},
    )
    assert response.status_code == 403
