from __future__ import annotations


def test_platform_admin_sees_full_catalog(client, h):
    response = client.get("/api/v1/permissions", headers=h(1))
    assert response.status_code == 200
    data = response.json()["data"]
    assert len(data) == 31
    assert any(item["permissionCode"] == "platform:institution:manage" for item in data)


def test_institution_admin_catalog_is_cropped(client, h):
    response = client.get("/api/v1/permissions", headers=h(3))
    assert response.status_code == 200
    data = response.json()["data"]
    assert len(data) == 12
    assert all(item["assignable"] for item in data)
    assert not any(item["permissionCode"].startswith("platform:") for item in data)


def test_platform_operator_catalog_is_assignable_only(client, h):
    response = client.get("/api/v1/permissions", headers=h(2))
    assert response.status_code == 200
    data = response.json()["data"]
    assert len(data) == 19
    assert all(item["assignable"] for item in data)


def test_campus_admin_cannot_read_catalog(client, h):
    response = client.get("/api/v1/permissions", headers=h(4))
    assert response.status_code == 403
    assert response.json()["code"] == "PERMISSION_DENIED"
