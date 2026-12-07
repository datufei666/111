from __future__ import annotations


def test_me_returns_current_user(client, h):
    response = client.get("/api/v1/me", headers=h(1))
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["userId"] == 1
    assert data["nickname"] == "沈知远"
    assert data["mobile"] == "13800000001"


def test_me_requires_user_header(client):
    response = client.get("/api/v1/me")
    assert response.status_code == 401
    assert response.json()["code"] == "MISSING_USER_ID"


def test_me_permissions_for_institution_admin(client, h):
    response = client.get("/api/v1/me/permissions", headers=h(3))
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["userId"] == 3
    assert len(data["institutionMemberships"]) == 1
    assert "user:account:create" in data["permissions"]
    assert "platform:user:create" not in data["permissions"]
    assert data["contextRequired"] is False


def test_me_permissions_for_platform_admin(client, h):
    response = client.get("/api/v1/me/permissions", headers=h(1))
    data = response.json()["data"]
    assert response.status_code == 200
    assert data["platformRoles"][0]["roleCode"] == "platform_admin"
    assert len(data["permissions"]) == 19


def test_me_permissions_for_learner(client, h):
    response = client.get("/api/v1/me/permissions", headers=h(14))
    data = response.json()["data"]
    assert response.status_code == 200
    assert data["isLearner"] is True
    assert data["institutionMemberships"] == []
    assert data["permissions"] == []


def test_disabled_user_is_rejected(client, h):
    response = client.get("/api/v1/me", headers=h(15))
    assert response.status_code == 403
    assert response.json()["code"] == "ACCOUNT_DISABLED"


def test_me_institutions(client, h):
    response = client.get("/api/v1/me/institutions", headers=h(5))
    assert response.status_code == 200
    data = response.json()["data"]
    assert len(data) == 1
    assert data[0]["institutionId"] == 1
    assert data[0]["campusId"] == 1
