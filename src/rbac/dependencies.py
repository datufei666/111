from __future__ import annotations

from typing import Annotated

from fastapi import Depends, Header, Request
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import forbidden, unauthorized, unprocessable
from .authz import RbacContext, require_permission, resolve_context


def get_user_id(x_user_id: Annotated[str | None, Header(alias="X-User-Id")] = None) -> int:
    if x_user_id is None or not x_user_id.strip():
        raise unauthorized("MISSING_USER_ID", "缺少请求头 X-User-Id")
    if not x_user_id.isdigit():
        raise unauthorized("INVALID_USER_ID", "X-User-Id 必须为合法数字")
    return int(x_user_id)


def _optional_int(value: str | None, field: str) -> int | None:
    if value is None or value == "":
        return None
    if not value.isdigit():
        raise unprocessable("VALIDATION_ERROR", f"{field} 必须为数字")
    return int(value)


def current_context(
    user_id: Annotated[int, Depends(get_user_id)],
    db: Annotated[Session, Depends(get_db)],
    x_institution_id: Annotated[str | None, Header(alias="X-Institution-Id")] = None,
) -> RbacContext:
    institution_id = _optional_int(x_institution_id, "X-Institution-Id")
    return resolve_context(db, user_id, institution_id=institution_id, require_institution=False)


def rbac_permission(permission: str, *, require_institution: bool = True):
    def dependency(
        request: Request,
        user_id: Annotated[int, Depends(get_user_id)],
        db: Annotated[Session, Depends(get_db)],
        x_institution_id: Annotated[str | None, Header(alias="X-Institution-Id")] = None,
    ) -> RbacContext:
        query_institution = _optional_int(request.query_params.get("institutionId"), "institutionId")
        header_institution = _optional_int(x_institution_id, "X-Institution-Id")
        if query_institution is not None and header_institution is not None and query_institution != header_institution:
            raise forbidden("INSTITUTION_CONTEXT_MISMATCH", "query institutionId 与 X-Institution-Id 不一致")
        institution_id = query_institution if query_institution is not None else header_institution
        context = resolve_context(
            db,
            user_id,
            institution_id=institution_id,
            require_institution=require_institution,
        )
        require_permission(context, permission)
        return context

    return dependency
