from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...database import get_db
from ...errors import not_found
from ...models import OrgCampus, OrgDepartment, OrgInstitution
from ...services.authz import AuthContext
from ...services.serializers import campus_payload, department_payload, institution_payload
from ...utils import ok
from ..deps import permission_dependency

router = APIRouter(prefix="/api/v1", tags=["organizations"])


@router.get("/platform/institutions")
def list_institutions(
    context: Annotated[AuthContext, Depends(permission_dependency("platform:institution:read"))],
    db: Annotated[Session, Depends(get_db)],
    q: str | None = Query(default=None),
):
    query = select(OrgInstitution).where(OrgInstitution.yn == 1)
    if q:
        like = f"%{q}%"
        query = query.where(OrgInstitution.institution_name.like(like))
    return ok([institution_payload(item) for item in db.scalars(query.order_by(OrgInstitution.id)).all()])


@router.get("/platform/institutions/{institution_id}")
def get_institution(
    institution_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("platform:institution:read"))],
    db: Annotated[Session, Depends(get_db)],
):
    institution = db.get(OrgInstitution, institution_id)
    if institution is None:
        raise not_found("INSTITUTION_NOT_FOUND", "机构不存在")
    return ok(institution_payload(institution))


@router.get("/institutions/{institution_id}/campuses")
def list_campuses(
    institution_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("org:campus:read", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    query = select(OrgCampus).where(
        OrgCampus.institution_id == institution_id,
        OrgCampus.yn == 1,
    )
    if not context.platform_scope and ("institution", institution_id) not in context.scope_nodes:
        campus_ids = {node_id for node_type, node_id in context.scope_nodes if node_type == "campus"}
        dept_ids = {node_id for node_type, node_id in context.scope_nodes if node_type == "department"}
        if campus_ids:
            query = query.where(OrgCampus.id.in_(campus_ids))
        elif dept_ids:
            campus_ids = set(db.scalars(
                select(OrgDepartment.campus_id).where(OrgDepartment.id.in_(dept_ids), OrgDepartment.campus_id.is_not(None))
            ).all())
            query = query.where(OrgCampus.id.in_(campus_ids)) if campus_ids else query.where(False)
        else:
            query = query.where(False)
    rows = db.scalars(query.order_by(OrgCampus.id)).all()
    return ok([campus_payload(item) for item in rows])


@router.get("/institutions/{institution_id}/departments")
def list_departments(
    institution_id: int,
    context: Annotated[AuthContext, Depends(permission_dependency("org:department:read", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
    campusId: int | None = Query(default=None),
):
    query = select(OrgDepartment).where(
        OrgDepartment.institution_id == institution_id,
        OrgDepartment.yn == 1,
    )
    if campusId is not None:
        query = query.where(OrgDepartment.campus_id == campusId)
    if not context.platform_scope and ("institution", institution_id) not in context.scope_nodes:
        campus_ids = {node_id for node_type, node_id in context.scope_nodes if node_type == "campus"}
        dept_ids = {node_id for node_type, node_id in context.scope_nodes if node_type == "department"}
        if campus_ids:
            query = query.where(OrgDepartment.campus_id.in_(campus_ids))
        elif dept_ids:
            query = query.where(OrgDepartment.id.in_(dept_ids))
        else:
            query = query.where(False)
    rows = db.scalars(query.order_by(OrgDepartment.sort_no, OrgDepartment.id)).all()
    return ok([department_payload(item) for item in rows])
