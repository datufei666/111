from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from ...database import get_db
from ...models import OrgCampus, OrgDepartment, OrgInstitution, StudentProfile, SysUser
from ...services.authz import (
    active_memberships,
    get_user,
    has_student_profile,
    load_institution_bindings,
    load_platform_bindings,
)
from ...services.serializers import role_binding_payload, role_scope_label, user_payload
from ...utils import ok
from ..deps import get_user_id

router = APIRouter(prefix="/api/v1", tags=["me"])


@router.get("/me")
def me(
    user_id: Annotated[int, Depends(get_user_id)],
    db: Annotated[Session, Depends(get_db)],
):
    user = get_user(db, user_id)
    return ok(user_payload(db, user))


@router.get("/me/permissions")
def my_permissions(
    request: Request,
    user_id: Annotated[int, Depends(get_user_id)],
    db: Annotated[Session, Depends(get_db)],
):
    user = get_user(db, user_id)
    platform_bindings = load_platform_bindings(db, user_id)
    memberships = active_memberships(db, user_id)
    header = request.headers.get("X-Institution-Id")
    context_institution_id = int(header) if header and header.isdigit() else (
        memberships[0].institution_id if len(memberships) == 1 else None
    )

    platform_permissions = sorted({code for binding in platform_bindings for code in binding.permission_codes})
    membership_payloads = []
    all_permissions: set[str] = set(platform_permissions)
    for membership in memberships:
        bindings = load_institution_bindings(db, user_id, membership.institution_id)
        permissions = sorted({code for binding in bindings for code in binding.permission_codes})
        all_permissions.update(permissions)
        institution = db.get(OrgInstitution, membership.institution_id)
        campus = db.get(OrgCampus, membership.campus_id) if membership.campus_id else None
        dept = db.get(OrgDepartment, membership.dept_id) if membership.dept_id else None
        membership_payloads.append({
            "institutionId": membership.institution_id,
            "institutionName": institution.institution_name if institution else None,
            "campusId": membership.campus_id,
            "campusName": campus.campus_name if campus else None,
            "deptId": membership.dept_id,
            "deptName": dept.dept_name if dept else None,
            "roles": [role_binding_payload(db, binding, primary=binding.role_id == membership.staff_role_id) for binding in bindings],
            "permissions": permissions,
        })

    if context_institution_id is not None:
        current_permissions = sorted({
            code
            for binding in load_institution_bindings(db, user_id, context_institution_id)
            for code in binding.permission_codes
        } | set(platform_permissions))
    else:
        current_permissions = platform_permissions

    return ok({
        "userId": user.id,
        "isLearner": has_student_profile(db, user_id),
        "platformRoles": [{"roleCode": binding.role_code, "roleName": binding.role_name} for binding in platform_bindings],
        "institutionMemberships": membership_payloads,
        "contextRequired": len(memberships) > 1 and context_institution_id is None,
        "permissions": current_permissions,
    })


@router.get("/me/institutions")
def my_institutions(
    user_id: Annotated[int, Depends(get_user_id)],
    db: Annotated[Session, Depends(get_db)],
):
    memberships = active_memberships(db, user_id)
    items = []
    for membership in memberships:
        institution = db.get(OrgInstitution, membership.institution_id)
        campus = db.get(OrgCampus, membership.campus_id) if membership.campus_id else None
        dept = db.get(OrgDepartment, membership.dept_id) if membership.dept_id else None
        items.append({
            "institutionId": membership.institution_id,
            "institutionName": institution.institution_name if institution else None,
            "campusId": membership.campus_id,
            "campusName": campus.campus_name if campus else None,
            "deptId": membership.dept_id,
            "deptName": dept.dept_name if dept else None,
        })
    return ok(items)
