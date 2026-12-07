from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ...database import get_db
from ...schemas import PlatformRoleAssignment, PlatformUserCreate, PlatformUserUpdate
from ...services.authz import AuthContext
from ...services.serializers import user_payload
from ...services.users import (
    create_platform_user,
    disable_global_user,
    enable_global_user,
    get_platform_user,
    list_platform_users,
    replace_platform_roles,
    update_platform_user,
)
from ...utils import ok, page_payload, pagination
from ..deps import permission_dependency

router = APIRouter(prefix="/api/v1/platform/users", tags=["platform-users"])


@router.get("")
def list_users(
    context: Annotated[AuthContext, Depends(permission_dependency("platform:user:read"))],
    db: Annotated[Session, Depends(get_db)],
    q: str | None = Query(default=None),
    userType: str | None = Query(default=None),
    pageNo: int = Query(default=1),
    pageSize: int = Query(default=20),
):
    offset, limit = pagination(pageNo, pageSize)
    users, total = list_platform_users(db, context, q=q, user_type=userType, offset=offset, limit=limit)
    return ok(page_payload(users, total, pageNo, pageSize))


@router.post("")
def create_user(
    payload: PlatformUserCreate,
    context: Annotated[AuthContext, Depends(permission_dependency("platform:user:create"))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(create_platform_user(db, context, payload))


@router.get("/{user_id}")
def get_user_detail(
    user_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("platform:user:read"))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(get_platform_user(db, context, user_id))


@router.patch("/{user_id}")
def update_user(
    user_id: int,
    payload: PlatformUserUpdate,
    context: Annotated[AuthContext, Depends(permission_dependency("platform:user:update"))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(update_platform_user(db, context, user_id, payload))


@router.post("/{user_id}/disable")
def disable_user(
    user_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("platform:user:disable"))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(disable_global_user(db, context, user_id))


@router.post("/{user_id}/enable")
def enable_user(
    user_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("platform:user:disable"))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(enable_global_user(db, context, user_id))


@router.put("/{user_id}/platform-roles")
def set_platform_roles(
    user_id: int,
    payload: PlatformRoleAssignment,
    context: Annotated[AuthContext, Depends(permission_dependency("platform:role:assign"))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(replace_platform_roles(db, context, user_id, payload))
