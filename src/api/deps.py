from __future__ import annotations

from typing import Annotated

from fastapi import Depends, Header, Request
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import unauthorized, unprocessable
from ..services.authz import AuthContext, require_permission, resolve_context


def get_user_id(
    x_user_id: Annotated[str | None, Header(alias="X-User-Id")] = None,
) -> int:
    if x_user_id is None or not x_user_id.strip():
        raise unauthorized("MISSING_USER_ID", "缺少请求头 X-User-Id")
    if not x_user_id.isdigit():
        raise unauthorized("INVALID_USER_ID", "X-User-Id 必须为合法数字")
    return int(x_user_id)


def _parse_optional_int(value: str | None, name: str) -> int | None:
    if value is None or value == "":
        return None
    if not value.isdigit():
        raise unprocessable("VALIDATION_ERROR", f"{name} 必须为数字")
    return int(value)


def permission_dependency(permission: str, *, require_institution: bool = False):
    def dependency(
        request: Request,
        user_id: Annotated[int, Depends(get_user_id)],
        db: Annotated[Session, Depends(get_db)],
        x_institution_id: Annotated[str | None, Header(alias="X-Institution-Id")] = None,
    ) -> AuthContext:
        path_institution = request.path_params.get("institution_id")
        institution_id = _parse_optional_int(
            str(path_institution) if path_institution is not None else None,
            "institution_id",
        )
        header_institution_id = _parse_optional_int(x_institution_id, "X-Institution-Id")
        context = resolve_context(
            db,
            user_id,
            institution_id=institution_id,
            header_institution_id=header_institution_id,
            require_institution=require_institution,
        )
        require_permission(context, permission)
        return context

    return dependency


def current_context_dependency(*, require_institution: bool = False):
    def dependency(
        request: Request,
        user_id: Annotated[int, Depends(get_user_id)],
        db: Annotated[Session, Depends(get_db)],
        x_institution_id: Annotated[str | None, Header(alias="X-Institution-Id")] = None,
    ) -> AuthContext:
        path_institution = request.path_params.get("institution_id")
        institution_id = _parse_optional_int(
            str(path_institution) if path_institution is not None else None,
            "institution_id",
        )
        header_institution_id = _parse_optional_int(x_institution_id, "X-Institution-Id")
        return resolve_context(
            db,
            user_id,
            institution_id=institution_id,
            header_institution_id=header_institution_id,
            require_institution=require_institution,
        )

    return dependency
