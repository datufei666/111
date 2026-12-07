from __future__ import annotations


def test_institution_admin_lists_own_institution(client, h):
    response = client.get("/api/v1/institutions/1/users", headers=h(3))
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["total"] == 10
    assert len(data["list"]) == 10


def test_campus_admin_only_lists_campus_users_and_masks_contact(client, h):
    response = client.get("/api/v1/institutions/1/users", headers=h(4))
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["total"] == 6
    assert all(item["campusId"] == 1 for item in data["list"])
    assert any(item["mobile"] == "138****0004" for item in data["list"])


def test_learner_cannot_list_users(client, h):
    response = client.get("/api/v1/institutions/1/users", headers=h(14))
    assert response.status_code == 403
    assert response.json()["code"] == "PERMISSION_DENIED"


def test_create_user_and_duplicate_contact(client, h):
    body = {
        "nickname": "测试新增",
        "mobile": "13911112222",
        "email": "test@xinghe.edu",
        "campusId": 1,
        "deptId": 2,
        "roles": [{"roleCode": "teacher_primary", "dataScopeType": "self", "scopeNodeId": 0, "primary": True}],
    }
    response = client.post("/api/v1/institutions/1/users", headers=h(3), json=body)
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["nickname"] == "测试新增"
    assert data["roles"][0]["roleCode"] == "teacher_primary"
    duplicate = client.post("/api/v1/institutions/1/users", headers=h(3), json=body)
    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "DUPLICATE_MOBILE"


def test_campus_admin_cannot_create_user(client, h):
    body = {
        "nickname": "无权限新增",
        "mobile": "13911113333",
        "roles": [{"roleCode": "teacher_primary", "dataScopeType": "self", "scopeNodeId": 0, "primary": True}],
    }
    response = client.post("/api/v1/institutions/1/users", headers=h(4), json=body)
    assert response.status_code == 403


def test_membership_disable_and_enable(client, h):
    disabled = client.post("/api/v1/institutions/1/users/6/disable", headers=h(3))
    assert disabled.status_code == 200
    assert disabled.json()["data"]["status"] == "membership"
    # Global account remains usable; only this institution membership is disabled.
    assert client.get("/api/v1/me", headers=h(6)).status_code == 200
    enabled = client.post("/api/v1/institutions/1/users/6/enable", headers=h(3))
    assert enabled.status_code == 200
    assert enabled.json()["data"]["status"] == "active"


def test_replace_institution_roles(client, h):
    body = {
        "roles": [{"roleCode": "class_teacher", "dataScopeType": "campus", "scopeNodeId": 1, "primary": True}]
    }
    response = client.put("/api/v1/institutions/1/users/6/roles", headers=h(3), json=body)
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["roles"][0]["roleCode"] == "class_teacher"
    assert data["roles"][0]["primary"] is True


def test_last_institution_admin_is_protected(client, h):
    response = client.post("/api/v1/institutions/1/users/3/disable", headers=h(1))
    assert response.status_code == 403
    assert response.json()["code"] == "LAST_ADMIN_PROTECTED"


def test_cannot_disable_self(client, h):
    response = client.post("/api/v1/institutions/1/users/3/disable", headers=h(3))
    assert response.status_code == 403
    assert response.json()["code"] == "CANNOT_DISABLE_SELF"


def test_user_detail_and_status_filter(client, h):
    detail = client.get("/api/v1/institutions/1/users/6", headers=h(3))
    assert detail.status_code == 200
    assert detail.json()["data"]["nickname"] == "许安然"
    disabled = client.get("/api/v1/institutions/1/users", headers=h(3), params={"status": "disabled"})
    assert disabled.status_code == 200
    assert disabled.json()["data"]["total"] == 1
    assert disabled.json()["data"]["list"][0]["nickname"] == "沈墨"
