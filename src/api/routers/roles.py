from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ...schemas import InstitutionRoleCreate, InstitutionRoleUpdate, RolePermissionUpdate
from ...services.authz import AuthContext
from ...services.roles import (
    create_institution_role,
    delete_institution_role,
    list_institution_roles,
    list_platform_roles,
    set_role_permissions,
    update_institution_role,
)
from ...utils import ok
from ..deps import permission_dependency

router = APIRouter(prefix="/api/v1", tags=["roles"])


@router.get("/platform/roles")
def platform_roles(
    context: Annotated[AuthContext, Depends(permission_dependency("platform:role:read"))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(list_platform_roles(db))


@router.get("/institutions/{institution_id}/roles")
def institution_roles(
    institution_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("role:definition:read", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(list_institution_roles(db, context, institution_id))


@router.post("/institutions/{institution_id}/roles")
def create_role(
    institution_id: int,
    payload: InstitutionRoleCreate,
    context: Annotated[AuthContext, Depends(permission_dependency("role:definition:manage", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(create_institution_role(db, context, institution_id, payload))


@router.patch("/institutions/{institution_id}/roles/{role_id}")
def update_role(
    institution_id: int,
    role_id: int,
    payload: InstitutionRoleUpdate,
    context: Annotated[AuthContext, Depends(permission_dependency("role:definition:manage", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(update_institution_role(db, context, institution_id, role_id, payload))


@router.delete("/institutions/{institution_id}/roles/{role_id}")
def delete_role(
    institution_id: int,
    role_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("role:definition:manage", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    delete_institution_role(db, context, institution_id, role_id)
    return ok(None)


@router.put("/institutions/{institution_id}/roles/{role_id}/permissions")
def put_role_permissions(
    institution_id: int,
    role_id: int,
    payload: RolePermissionUpdate,
    context: Annotated[AuthContext, Depends(permission_dependency("role:definition:manage", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(set_role_permissions(db, context, institution_id, role_id, payload))
