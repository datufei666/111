from __future__ import annotations


def test_platform_admin_lists_institutions(client, h):
    response = client.get("/api/v1/platform/institutions", headers=h(1))
    assert response.status_code == 200
    assert len(response.json()["data"]) == 3


def test_institution_admin_lists_campuses_and_departments(client, h):
    campuses = client.get("/api/v1/institutions/1/campuses", headers=h(3))
    assert campuses.status_code == 200
    assert len(campuses.json()["data"]) == 2
    departments = client.get("/api/v1/institutions/1/departments", headers=h(3))
    assert departments.status_code == 200
    assert len(departments.json()["data"]) == 6


def test_platform_admin_can_cross_institution_read(client, h):
    response = client.get("/api/v1/institutions/2/campuses", headers=h(1))
    assert response.status_code == 200
    assert response.json()["data"][0]["campusName"] == "海淀校区"


def test_institution_admin_cannot_cross_institution(client, h):
    response = client.get("/api/v1/institutions/2/campuses", headers=h(3))
    assert response.status_code == 403


def test_campus_admin_can_read_own_campus_list(client, h):
    response = client.get("/api/v1/institutions/1/campuses", headers=h(4))
    assert response.status_code == 200
    assert len(response.json()["data"]) == 1
    assert response.json()["data"][0]["campusName"] == "浦东校区"
