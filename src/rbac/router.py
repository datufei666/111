from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..utils import ok
from .authz import RbacContext, permission_catalog
from .dependencies import current_context, get_user_id, rbac_permission
from .schemas import RbacAssignmentRequest, RbacCheckRequest
from .service import (
    assign_roles,
    check_permission,
    list_roles,
    matrix,
    me,
    permission_payload,
    user_permissions,
)

router = APIRouter(prefix="/api/v1/rbac", tags=["rbac"])


@router.get("/health")
def rbac_health():
    return ok({"module": "rbac", "status": "ok"})


@router.get("/me")
def rbac_me(
    user_id: Annotated[int, Depends(get_user_id)],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(me(db, user_id))


@router.get("/permissions")
def rbac_permissions(
    context: Annotated[RbacContext, Depends(rbac_permission("permission:catalog:read"))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok([permission_payload(item) for item in permission_catalog(db, context)])


@router.get("/roles")
def rbac_roles(
    context: Annotated[RbacContext, Depends(rbac_permission("role:definition:read"))],
    db: Annotated[Session, Depends(get_db)],
    institutionId: int | None = Query(default=None),
):
    return ok(list_roles(db, context, institutionId))


@router.get("/matrix")
def rbac_matrix(
    context: Annotated[RbacContext, Depends(rbac_permission("role:definition:read"))],
    db: Annotated[Session, Depends(get_db)],
    institutionId: int | None = Query(default=None),
):
    return ok(matrix(db, context, institutionId))


@router.get("/users/{user_id}/permissions")
def rbac_user_permissions(
    user_id: int,
    context: Annotated[RbacContext, Depends(rbac_permission("role:definition:read"))],
    db: Annotated[Session, Depends(get_db)],
    institutionId: int | None = Query(default=None),
):
    return ok(user_permissions(db, context, user_id, institutionId))


@router.post("/check")
def rbac_check(
    payload: RbacCheckRequest,
    context: Annotated[RbacContext, Depends(rbac_permission("role:definition:read"))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok(check_permission(db, context, payload))


@router.put("/users/{user_id}/roles")
def rbac_assign_roles(
    user_id: int,
    payload: RbacAssignmentRequest,
    context: Annotated[RbacContext, Depends(rbac_permission("user:role:assign"))],
    db: Annotated[Session, Depends(get_db)],
    institutionId: int | None = Query(default=None),
):
    return ok(assign_roles(db, context, user_id, institutionId, payload))


@router.get("/context")
def rbac_context(
    context: Annotated[RbacContext, Depends(current_context)],
):
    return ok({
        "userId": context.user_id,
        "institutionId": context.institution_id,
        "permissions": sorted(context.permissions),
        "scopeNodes": [{"type": node_type, "id": node_id} for node_type, node_id in sorted(context.scope_nodes)],
        "platformScope": context.platform_scope,
        "isLearner": context.is_learner,
    })
