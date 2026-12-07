from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ...database import get_db
from ...schemas import InstitutionRoleAssignment, InstitutionUserCreate, InstitutionUserUpdate
from ...services.authz import AuthContext
from ...services.users import (
    create_institution_user,
    disable_membership,
    enable_membership,
    get_institution_user,
    list_institution_users,
    replace_institution_roles,
    update_institution_user,
)
from ...utils import ok, page_payload, pagination
from ..deps import permission_dependency

router = APIRouter(prefix="/api/v1/institutions/{institution_id}/users", tags=["institution-users"])


@router.get("")
def list_users(
    institution_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("user:account:read", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
    q: str | None = Query(default=None),
    roleCode: str | None = Query(default=None),
    status: str | None = Query(default=None),
    campusId: int | None = Query(default=None),
    deptId: int | None = Query(default=None),
    pageNo: int = Query(default=1),
    pageSize: int = Query(default=20),
):
    offset, limit = pagination(pageNo, pageSize)
    users, total = list_institution_users(
        db, context, institution_id, q=q, role_code=roleCode, status=status,
        campus_id=campusId, dept_id=deptId, offset=offset, limit=limit,
    )
    return ok(page_payload(users, total, pageNo, pageSize))


@router.post("")
def create_user(
    institution_id: int,
    payload: InstitutionUserCreate,
    context: Annotated[AuthContext, Depends(permission_dependency("user:account:create", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(create_institution_user(db, context, institution_id, payload))


@router.get("/{user_id}")
def get_user(
    institution_id: int,
    user_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("user:account:read", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(get_institution_user(db, context, institution_id, user_id))


@router.patch("/{user_id}")
def update_user(
    institution_id: int,
    user_id: int,
    payload: InstitutionUserUpdate,
    context: Annotated[AuthContext, Depends(permission_dependency("user:account:update", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(update_institution_user(db, context, institution_id, user_id, payload))


@router.post("/{user_id}/disable")
def disable_user(
    institution_id: int,
    user_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("user:account:disable", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(disable_membership(db, context, institution_id, user_id))


@router.post("/{user_id}/enable")
def enable_user(
    institution_id: int,
    user_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("user:account:disable", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(enable_membership(db, context, institution_id, user_id))


@router.put("/{user_id}/roles")
def set_user_roles(
    institution_id: int,
    user_id: int,
    payload: InstitutionRoleAssignment,
    context: Annotated[AuthContext, Depends(permission_dependency("user:role:assign", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(replace_institution_roles(db, context, institution_id, user_id, payload))
