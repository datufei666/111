from __future__ import annotations

import json
from datetime import datetime
from typing import Any

from sqlalchemy import or_, select, func
from sqlalchemy.orm import Session

from ..errors import forbidden, not_found
from ..models import SysAuditLog
from ..utils import local_now, new_request_id
from .authz import AuthContext


def write_audit(
    db: Session,
    *,
    operator_user_id: int | None,
    action: str,
    resource_type: str,
    resource_id: int | None = None,
    institution_id: int | None = None,
    campus_id: int | None = None,
    dept_id: int | None = None,
    target_user_id: int | None = None,
    result: str = "success",
    error_code: str | None = None,
    request_id: str | None = None,
    detail: dict[str, Any] | None = None,
) -> SysAuditLog:
    occurred = local_now()
    log = SysAuditLog(
        occurred_at=occurred,
        operator_user_id=operator_user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        institution_id=institution_id,
        campus_id=campus_id,
        dept_id=dept_id,
        target_user_id=target_user_id,
        result=result,
        error_code=error_code,
        request_id=request_id or new_request_id(),
        ip=None,
        user_agent=None,
        detail_json=json.dumps(detail or {}, ensure_ascii=False),
        created_at=occurred,
    )
    db.add(log)
    return log


def _scope_conditions(context: AuthContext):
    if context.platform_scope:
        return None
    conditions = []
    for node_type, node_id in context.scope_nodes:
        if node_type == "institution":
            conditions.append(SysAuditLog.institution_id == node_id)
        elif node_type == "campus":
            conditions.append(SysAuditLog.campus_id == node_id)
        elif node_type == "department":
            conditions.append(SysAuditLog.dept_id == node_id)
        elif node_type == "self":
            conditions.append(or_(
                SysAuditLog.operator_user_id == context.user_id,
                SysAuditLog.target_user_id == context.user_id,
            ))
    return or_(*conditions) if conditions else (SysAuditLog.operator_user_id == context.user_id)


def list_audit_logs(
    db: Session,
    context: AuthContext,
    *,
    action: str | None = None,
    result: str | None = None,
    operator_user_id: int | None = None,
    target_user_id: int | None = None,
    institution_id: int | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    offset: int = 0,
    limit: int = 20,
) -> tuple[list[SysAuditLog], int]:
    query = select(SysAuditLog)
    conditions = []
    scope_condition = _scope_conditions(context)
    if scope_condition is not None:
        conditions.append(scope_condition)
    if action:
        conditions.append(SysAuditLog.action == action)
    if result:
        conditions.append(SysAuditLog.result == result)
    if operator_user_id is not None:
        conditions.append(SysAuditLog.operator_user_id == operator_user_id)
    if target_user_id is not None:
        conditions.append(SysAuditLog.target_user_id == target_user_id)
    if institution_id is not None:
        conditions.append(SysAuditLog.institution_id == institution_id)
    if date_from:
        conditions.append(SysAuditLog.occurred_at >= date_from)
    if date_to:
        conditions.append(SysAuditLog.occurred_at <= date_to)
    if conditions:
        from sqlalchemy import and_
        query = query.where(and_(*conditions))
    total = int(db.scalar(select(func.count()).select_from(query.subquery())) or 0)
    rows = list(db.scalars(query.order_by(SysAuditLog.occurred_at.desc(), SysAuditLog.id.desc()).offset(offset).limit(limit)).all())
    return rows, total


def get_audit_log(db: Session, context: AuthContext, audit_id: int) -> SysAuditLog:
    log = db.get(SysAuditLog, audit_id)
    if log is None:
        raise not_found("AUDIT_NOT_FOUND", "审计记录不存在")
    scope_condition = _scope_conditions(context)
    if scope_condition is not None:
        in_scope = db.scalar(
            select(SysAuditLog.id).where(SysAuditLog.id == audit_id, scope_condition)
        )
        if in_scope is None:
            raise forbidden("DATA_SCOPE_DENIED", "审计记录不在当前数据范围")
    return log
