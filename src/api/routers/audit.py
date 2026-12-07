from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ...database import get_db
from ...services.audit import get_audit_log, list_audit_logs
from ...services.authz import AuthContext
from ...services.serializers import audit_payload
from ...utils import ok, page_payload, pagination
from ..deps import permission_dependency

router = APIRouter(prefix="/api/v1", tags=["audit"])


@router.get("/audit-logs")
def audit_logs(
    context: Annotated[AuthContext, Depends(permission_dependency("audit:log:read", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
    action: str | None = Query(default=None),
    result: str | None = Query(default=None),
    operatorUserId: int | None = Query(default=None),
    targetUserId: int | None = Query(default=None),
    institutionId: int | None = Query(default=None),
    from_: str | None = Query(default=None, alias="from"),
    to: str | None = Query(default=None),
    pageNo: int = Query(default=1),
    pageSize: int = Query(default=20),
):
    offset, limit = pagination(pageNo, pageSize)
    logs, total = list_audit_logs(
        db, context, action=action, result=result, operator_user_id=operatorUserId,
        target_user_id=targetUserId, institution_id=institutionId, date_from=from_,
        date_to=to, offset=offset, limit=limit,
    )
    return ok(page_payload([audit_payload(log) for log in logs], total, pageNo, pageSize))


@router.get("/audit-logs/{audit_id}")
def audit_detail(
    audit_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("audit:log:read", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(audit_payload(get_audit_log(db, context, audit_id)))
