from __future__ import annotations


def test_institution_admin_sees_institution_audit_logs(client, h):
    response = client.get("/api/v1/audit-logs", headers=h(3))
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["total"] == 9


def test_audit_result_filter(client, h):
    response = client.get("/api/v1/audit-logs", headers=h(3), params={"result": "denied"})
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["total"] == 2
    assert all(item["result"] == "denied" for item in data["list"])


def test_audit_detail_and_cross_scope_denial(client, h):
    detail = client.get("/api/v1/audit-logs/4", headers=h(3))
    assert detail.status_code == 200
    assert detail.json()["data"]["auditId"] == 4
    cross = client.get("/api/v1/audit-logs/10", headers=h(3))
    assert cross.status_code == 403
    assert cross.json()["code"] == "DATA_SCOPE_DENIED"


def test_campus_admin_cannot_read_audit(client, h):
    response = client.get("/api/v1/audit-logs", headers=h(4))
    assert response.status_code == 403
    assert response.json()["code"] == "PERMISSION_DENIED"


def test_platform_admin_sees_all_audit_logs(client, h):
    response = client.get("/api/v1/audit-logs", headers=h(1))
    assert response.status_code == 200
    assert response.json()["data"]["total"] == 12
