from __future__ import annotations


def test_platform_admin_lists_platform_accounts(client, h):
    response = client.get("/api/v1/platform/users", headers=h(1))
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["total"] == 5
    assert any(item["nickname"] == "顾清和" for item in data["list"])
    assert any(item["nickname"] == "林岚" for item in data["list"])


def test_platform_operator_is_read_only(client, h):
    listed = client.get("/api/v1/platform/users", headers=h(2))
    assert listed.status_code == 200
    body = {
        "userType": "platform_operator",
        "nickname": "无权新增",
        "mobile": "13911114444",
        "platformRoleCodes": ["platform_operator"],
    }
    forbidden = client.post("/api/v1/platform/users", headers=h(2), json=body)
    assert forbidden.status_code == 403


def test_create_platform_operator_and_institution_admin(client, h):
    operator = {
        "userType": "platform_operator",
        "nickname": "新运营",
        "mobile": "13911115555",
        "email": "newops@edu.example",
        "platformRoleCodes": ["platform_operator"],
    }
    response = client.post("/api/v1/platform/users", headers=h(1), json=operator)
    assert response.status_code == 200
    assert response.json()["data"]["userType"] == "platform"

    admin = {
        "userType": "institution_admin",
        "nickname": "新机构管理员",
        "mobile": "13911116666",
        "institutionId": 1,
        "roleCode": "institution_admin",
    }
    response = client.post("/api/v1/platform/users", headers=h(1), json=admin)
    assert response.status_code == 200
    assert response.json()["data"]["userType"] == "staff"
    assert response.json()["data"]["roles"][0]["roleCode"] == "institution_admin"


def test_global_disable_and_enable(client, h):
    disabled = client.post("/api/v1/platform/users/2/disable", headers=h(1))
    assert disabled.status_code == 200
    assert disabled.json()["data"]["status"] == "disabled"
    me = client.get("/api/v1/me", headers=h(2))
    assert me.status_code == 403
    assert me.json()["code"] == "ACCOUNT_DISABLED"
    enabled = client.post("/api/v1/platform/users/2/enable", headers=h(1))
    assert enabled.status_code == 200


def test_cannot_disable_self(client, h):
    response = client.post("/api/v1/platform/users/1/disable", headers=h(1))
    assert response.status_code == 403
    assert response.json()["code"] == "CANNOT_DISABLE_SELF"


def test_replace_platform_roles(client, h):
    response = client.put(
        "/api/v1/platform/users/2/platform-roles",
        headers=h(1),
        json={"platformRoleCodes": ["platform_admin"]},
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["roles"][0]["roleCode"] == "platform_admin"


def test_update_platform_user(client, h):
    response = client.patch(
        "/api/v1/platform/users/2",
        headers=h(1),
        json={"nickname": "顾清和（更新）", "email": "gu2@edu.example"},
    )
    assert response.status_code == 200
    assert response.json()["data"]["nickname"] == "顾清和（更新）"
