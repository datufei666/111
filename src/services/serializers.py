from __future__ import annotations

import json

from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session

from ..models import (
    OrgCampus,
    OrgDepartment,
    OrgInstitution,
    OrgStaffRole,
    StaffProfile,
    StudentProfile,
    SysAuditLog,
    SysPermission,
    SysPlatformRole,
    SysUser,
    SysUserRole,
)
from ..utils import mask_email, mask_mobile
from .authz import (
    AuthContext,
    RoleBinding,
    all_staff_profiles,
    load_institution_bindings,
    load_platform_bindings,
)

SCOPE_LABELS = {
    "platform": "平台全部",
    "institution": "本机构",
    "campus": "本校区",
    "department": "本部门",
    "self": "仅本人",
}


def role_scope_label(db: Session, scope_type: str, scope_node_id: int) -> str:
    if scope_type == "platform":
        return "平台全部"
    if scope_type == "self":
        return "仅本人"
    if scope_type == "institution":
        institution = db.get(OrgInstitution, scope_node_id)
        return institution.institution_name if institution else "本机构"
    if scope_type == "campus":
        campus = db.get(OrgCampus, scope_node_id)
        return campus.campus_name if campus else "本校区"
    if scope_type == "department":
        dept = db.get(OrgDepartment, scope_node_id)
        return dept.dept_name if dept else "本部门"
    return SCOPE_LABELS.get(scope_type, scope_type)


def role_binding_payload(db: Session, binding: RoleBinding, *, primary: bool = False) -> dict:
    return {
        "roleCode": binding.role_code,
        "roleName": binding.role_name,
        "scopeType": binding.scope_node_type,
        "scopeNodeId": binding.scope_node_id,
        "scopeLabel": role_scope_label(db, binding.scope_node_type, binding.scope_node_id),
        "primary": primary,
        "permissionCodes": sorted(binding.permission_codes),
    }


def all_user_bindings(db: Session, user_id: int) -> list[RoleBinding]:
    bindings = load_platform_bindings(db, user_id)
    for membership in all_staff_profiles(db, user_id):
        bindings.extend(load_institution_bindings(db, user_id, membership.institution_id))
    return bindings


def instructor_primary_role(db: Session, user_id: int, institution_id: int | None) -> OrgStaffRole | None:
    profile = db.scalar(
        select(StaffProfile).where(
            StaffProfile.user_id == user_id,
            StaffProfile.institution_id == institution_id if institution_id is not None else True,
        )
    )
    if profile is None:
        return None
    return db.get(OrgStaffRole, profile.staff_role_id)


def user_payload(
    db: Session,
    user: SysUser,
    *,
    context: AuthContext | None = None,
    institution_id: int | None = None,
) -> dict:
    platform_bindings = load_platform_bindings(db, user.id)
    profiles = all_staff_profiles(db, user.id)
    if institution_id is not None:
        profiles = [profile for profile in profiles if profile.institution_id == institution_id]
    institution_bindings: list[RoleBinding] = []
    for profile in profiles:
        institution_bindings.extend(load_institution_bindings(db, user.id, profile.institution_id))

    user_type = "platform" if platform_bindings else ("learner" if not profiles and has_student(db, user.id) else "staff")
    active_profiles = [profile for profile in profiles if profile.yn == 1]
    if user.yn != 1:
        status_key = "disabled"
        status_label = "账号停用"
    elif user_type != "platform" and profiles and not active_profiles:
        status_key = "membership"
        status_label = "任职停用"
    else:
        status_key = "active"
        status_label = "启用"

    roles: list[dict] = []
    if platform_bindings:
        for index, binding in enumerate(platform_bindings):
            roles.append(role_binding_payload(db, binding, primary=index == 0))
    primary_profile = active_profiles[0] if active_profiles else (profiles[0] if profiles else None)
    for profile in profiles:
        profile_bindings = load_institution_bindings(db, user.id, profile.institution_id)
        for binding in profile_bindings:
            roles.append(role_binding_payload(db, binding, primary=binding.role_id == profile.staff_role_id))

    scope_context = context
    sensitive = scope_context.can_see_sensitive() if scope_context else True
    first_profile = primary_profile
    return {
        "userId": user.id,
        "nickname": user.nickname,
        "realName": user.real_name,
        "mobile": user.mobile if sensitive else mask_mobile(user.mobile),
        "email": user.email if sensitive else mask_email(user.email),
        "gender": user.gender,
        "birthday": user.birthday,
        "userType": user_type,
        "institutionId": first_profile.institution_id if first_profile else None,
        "institutionName": _institution_name(db, first_profile.institution_id if first_profile else None),
        "campusId": first_profile.campus_id if first_profile else None,
        "campusName": _campus_name(db, first_profile.campus_id if first_profile else None),
        "deptId": first_profile.dept_id if first_profile else None,
        "deptName": _department_name(db, first_profile.dept_id if first_profile else None),
        "staffNo": first_profile.staff_no if first_profile else None,
        "roles": roles,
        "status": status_key,
        "statusLabel": status_label,
        "membershipStatus": "disabled" if status_key == "membership" else "active",
        "lastLoginAt": user.last_login_at,
        "createdAt": user.created_at,
    }


def user_brief(db: Session, user: SysUser) -> dict:
    return user_payload(db, user)


def role_payload(db: Session, role: OrgStaffRole | SysPlatformRole, *, role_type: str) -> dict:
    permission_ids: list[int]
    if role_type == "platform":
        from ..models import SysPlatformRolePermission

        permission_ids = list(
            db.scalars(
                select(SysPlatformRolePermission.permission_id).where(
                    SysPlatformRolePermission.role_id == role.id,
                    SysPlatformRolePermission.yn == 1,
                )
            ).all()
        )
    else:
        from ..models import OrgRolePermission

        permission_ids = list(
            db.scalars(
                select(OrgRolePermission.permission_id).where(
                    OrgRolePermission.role_id == role.id,
                    OrgRolePermission.yn == 1,
                )
            ).all()
        )
    codes = list(
        db.scalars(
            select(SysPermission.permission_code).where(
                SysPermission.id.in_(permission_ids),
                SysPermission.yn == 1,
            ).order_by(SysPermission.id)
        ).all()
    ) if permission_ids else []
    return {
        "roleId": role.id,
        "roleType": role_type,
        "institutionId": getattr(role, "institution_id", None),
        "roleCode": role.role_code,
        "roleName": role.role_name,
        "roleCategory": getattr(role, "role_category", None),
        "scopeType": getattr(role, "data_scope_type", "platform"),
        "builtIn": bool(getattr(role, "built_in", 1)),
        "status": "active" if getattr(role, "yn", 1) == 1 else "disabled",
        "description": getattr(role, "description", None),
        "permissionCodes": codes,
        "userCount": role_user_count(db, role_type, role.id),
    }


def permission_payload(permission: SysPermission) -> dict:
    return {
        "permissionCode": permission.permission_code,
        "permissionName": permission.permission_name,
        "domain": permission.domain,
        "resource": permission.resource,
        "action": permission.action,
        "riskLevel": permission.risk_level,
        "assignable": bool(permission.assignable),
        "description": permission.description,
    }


def institution_payload(institution: OrgInstitution) -> dict:
    return {
        "institutionId": institution.id,
        "institutionCode": institution.institution_code,
        "institutionName": institution.institution_name,
        "institutionType": institution.institution_type,
        "province": institution.province,
        "city": institution.city,
        "district": institution.district,
        "address": institution.address,
        "status": "active" if institution.yn == 1 else "disabled",
    }


def campus_payload(campus: OrgCampus) -> dict:
    return {
        "campusId": campus.id,
        "institutionId": campus.institution_id,
        "campusCode": campus.campus_code,
        "campusName": campus.campus_name,
        "province": campus.province,
        "city": campus.city,
        "district": campus.district,
        "address": campus.address,
        "status": "active" if campus.yn == 1 else "disabled",
    }


def department_payload(dept: OrgDepartment) -> dict:
    return {
        "deptId": dept.id,
        "institutionId": dept.institution_id,
        "campusId": dept.campus_id,
        "parentId": dept.parent_id,
        "deptCode": dept.dept_code,
        "deptName": dept.dept_name,
        "status": "active" if dept.yn == 1 else "disabled",
    }


def audit_payload(log: SysAuditLog) -> dict:
    detail = {}
    if log.detail_json:
        try:
            detail = json.loads(log.detail_json)
        except json.JSONDecodeError:
            detail = {"raw": log.detail_json}
    return {
        "auditId": log.id,
        "occurredAt": log.occurred_at,
        "operatorUserId": log.operator_user_id,
        "action": log.action,
        "resourceType": log.resource_type,
        "resourceId": log.resource_id,
        "institutionId": log.institution_id,
        "campusId": log.campus_id,
        "deptId": log.dept_id,
        "targetUserId": log.target_user_id,
        "result": log.result,
        "errorCode": log.error_code,
        "requestId": log.request_id,
        "detail": detail,
    }


def role_user_count(db: Session, role_type: str, role_id: int) -> int:
    if role_type == "platform":
        return int(
            db.scalar(
                select(func.count(func.distinct(SysUserRole.user_id)))
                .join(SysUser, SysUser.id == SysUserRole.user_id)
                .where(
                    SysUserRole.role_type == "platform",
                    SysUserRole.role_id == role_id,
                    SysUserRole.yn == 1,
                    SysUser.yn == 1,
                )
            )
            or 0
        )
    return int(
        db.scalar(
            select(func.count(func.distinct(SysUserRole.user_id)))
            .join(SysUser, SysUser.id == SysUserRole.user_id)
            .join(StaffProfile, and_(
                StaffProfile.user_id == SysUserRole.user_id,
                StaffProfile.institution_id == SysUserRole.institution_id,
                StaffProfile.yn == 1,
            ))
            .where(
                SysUserRole.role_type == "institution",
                SysUserRole.role_id == role_id,
                SysUserRole.yn == 1,
                SysUser.yn == 1,
            )
        )
        or 0
    )


def has_student(db: Session, user_id: int) -> bool:
    return bool(
        db.scalar(
            select(func.count()).select_from(StudentProfile).where(
                StudentProfile.user_id == user_id,
                StudentProfile.yn == 1,
            )
        )
    )


def _institution_name(db: Session, institution_id: int | None) -> str | None:
    if institution_id is None:
        return None
    obj = db.get(OrgInstitution, institution_id)
    return obj.institution_name if obj else None


def _campus_name(db: Session, campus_id: int | None) -> str | None:
    if campus_id is None:
        return None
    obj = db.get(OrgCampus, campus_id)
    return obj.campus_name if obj else None


def _department_name(db: Session, dept_id: int | None) -> str | None:
    if dept_id is None:
        return None
    obj = db.get(OrgDepartment, dept_id)
    return obj.dept_name if obj else None
