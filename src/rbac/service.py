from __future__ import annotations

import json

from sqlalchemy import and_, delete, func, select
from sqlalchemy.orm import Session

from ..errors import forbidden, not_found, unprocessable
from ..models import OrgCampus, OrgDepartment, OrgInstitution, OrgStaffRole, StaffProfile, SysAuditLog, SysPermission, SysUserRole
from ..utils import local_now, new_request_id
from .authz import (
    RbacBinding,
    RbacContext,
    active_profiles,
    can_inspect_target,
    ensure_institution_admin_remains,
    ensure_same_institution,
    get_institution_id,
    get_staff_profile,
    get_user,
    load_institution_bindings,
    load_platform_bindings,
    permission_catalog,
    require_permission,
    resolve_context,
    role_permissions,
    validate_assignment,
)
from .schemas import RbacAssignmentRequest, RbacCheckRequest

SCOPE_LABELS = {
    "platform": "平台全部",
    "institution": "本机构",
    "campus": "本校区",
    "department": "本部门",
    "self": "仅本人",
}


def scope_label(db: Session, scope_type: str, scope_node_id: int) -> str:
    if scope_type == "institution":
        row = db.get(OrgInstitution, scope_node_id)
        return row.institution_name if row else "本机构"
    if scope_type == "campus":
        row = db.get(OrgCampus, scope_node_id)
        return row.campus_name if row else "本校区"
    if scope_type == "department":
        row = db.get(OrgDepartment, scope_node_id)
        return row.dept_name if row else "本部门"
    return SCOPE_LABELS.get(scope_type, scope_type)


def binding_payload(db: Session, binding: RbacBinding, *, primary: bool = False) -> dict:
    return {
        "roleCode": binding.role_code,
        "roleName": binding.role_name,
        "roleType": binding.role_type,
        "scopeType": binding.scope_type,
        "scopeNodeId": binding.scope_node_id,
        "scopeLabel": scope_label(db, binding.scope_type, binding.scope_node_id),
        "primary": primary,
        "permissionCodes": sorted(binding.permission_codes),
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


def role_user_count(db: Session, role_id: int) -> int:
    return int(db.scalar(
        select(func.count(func.distinct(SysUserRole.user_id)))
        .join(StaffProfile, and_(
            StaffProfile.user_id == SysUserRole.user_id,
            StaffProfile.institution_id == SysUserRole.institution_id,
            StaffProfile.yn == 1,
        ))
        .where(SysUserRole.role_type == "institution", SysUserRole.role_id == role_id, SysUserRole.yn == 1)
    ) or 0)


def role_payload(db: Session, role: OrgStaffRole) -> dict:
    permissions = role_permissions(db, "institution", role.id)
    return {
        "roleId": role.id,
        "roleCode": role.role_code,
        "roleName": role.role_name,
        "roleCategory": role.role_category,
        "scopeType": role.data_scope_type,
        "builtIn": bool(role.built_in),
        "status": "active" if role.yn == 1 else "disabled",
        "description": role.description,
        "permissionCodes": [row.permission_code for row in permissions],
        "userCount": role_user_count(db, role.id),
    }


def me(db: Session, user_id: int) -> dict:
    context = resolve_context(db, user_id, require_active=True)
    profiles = active_profiles(db, user_id)
    platform_bindings = load_platform_bindings(db, user_id)
    memberships = []
    all_permissions = {code for binding in platform_bindings for code in binding.permission_codes}
    scope_nodes = {("self", user_id)}
    if context.platform_scope:
        scope_nodes.add(("platform", 0))
    for profile in profiles:
        bindings = load_institution_bindings(db, user_id, profile.institution_id)
        permissions = sorted({code for binding in bindings for code in binding.permission_codes})
        all_permissions.update(permissions)
        institution = db.get(OrgInstitution, profile.institution_id)
        campus = db.get(OrgCampus, profile.campus_id) if profile.campus_id else None
        dept = db.get(OrgDepartment, profile.dept_id) if profile.dept_id else None
        memberships.append({
            "institutionId": profile.institution_id,
            "institutionName": institution.institution_name if institution else None,
            "campusId": profile.campus_id,
            "campusName": campus.campus_name if campus else None,
            "deptId": profile.dept_id,
            "deptName": dept.dept_name if dept else None,
            "roles": [binding_payload(db, binding, primary=binding.role_id == profile.staff_role_id) for binding in bindings],
            "permissions": permissions,
        })
        for binding in bindings:
            scope_nodes.add((binding.scope_type, binding.scope_node_id))
    return {
        "userId": user_id,
        "user": {
            "userId": context.user.id,
            "nickname": context.user.nickname,
            "realName": context.user.real_name,
            "status": "active" if context.user.yn == 1 else "disabled",
        },
        "isLearner": context.is_learner,
        "platformRoles": [{"roleCode": binding.role_code, "roleName": binding.role_name} for binding in platform_bindings],
        "institutionMemberships": memberships,
        "contextRequired": len(profiles) > 1,
        "permissions": sorted(all_permissions),
        "scopeNodes": [{"type": node_type, "id": node_id} for node_type, node_id in sorted(scope_nodes)],
    }


def matrix(db: Session, caller: RbacContext, requested_institution_id: int | None) -> dict:
    require_permission(caller, "role:definition:read")
    institution_id = get_institution_id(db, caller, requested_institution_id)
    ensure_same_institution(caller, institution_id)
    roles = list(db.scalars(
        select(OrgStaffRole).where(
            OrgStaffRole.institution_id == institution_id,
            OrgStaffRole.yn == 1,
        ).order_by(OrgStaffRole.sort_no, OrgStaffRole.id)
    ).all())
    permissions = permission_catalog(db, caller)
    return {
        "institutionId": institution_id,
        "roles": [role_payload(db, role) for role in roles],
        "permissions": [permission_payload(permission) for permission in permissions],
    }


def list_roles(db: Session, caller: RbacContext, requested_institution_id: int | None) -> list[dict]:
    return matrix(db, caller, requested_institution_id)["roles"]


def user_permissions(
    db: Session,
    caller: RbacContext,
    target_user_id: int,
    requested_institution_id: int | None,
) -> dict:
    require_permission(caller, "role:definition:read")
    target = resolve_context(
        db,
        target_user_id,
        institution_id=requested_institution_id,
        require_active=False,
        require_institution=requested_institution_id is not None,
    )
    if not can_inspect_target(caller, target):
        raise forbidden("DATA_SCOPE_DENIED", "目标用户不在当前数据范围")
    bindings = target.platform_bindings + target.institution_bindings
    roles = [
        binding_payload(
            db,
            binding,
            primary=bool(target.primary_profile and binding.role_id == target.primary_profile.staff_role_id and binding.role_type == "institution"),
        )
        for binding in bindings
    ]
    return {
        "userId": target.user.id,
        "nickname": target.user.nickname,
        "status": "active" if target.user.yn == 1 else "disabled",
        "institutionId": target.institution_id,
        "isPlatform": target.platform_scope,
        "isLearner": target.is_learner,
        "roles": roles,
        "permissions": sorted(target.permissions),
        "scopeNodes": [{"type": node_type, "id": node_id} for node_type, node_id in sorted(target.scope_nodes)],
    }


def check_permission(db: Session, caller: RbacContext, body: RbacCheckRequest) -> dict:
    require_permission(caller, "role:definition:read")
    permission = db.scalar(
        select(SysPermission).where(SysPermission.permission_code == body.permissionCode, SysPermission.yn == 1)
    )
    if permission is None:
        raise not_found("PERMISSION_NOT_FOUND", "权限点不存在")
    target = resolve_context(
        db,
        body.targetUserId,
        institution_id=body.institutionId,
        require_active=False,
        require_institution=body.institutionId is not None,
    )
    if not can_inspect_target(caller, target):
        raise forbidden("DATA_SCOPE_DENIED", "目标用户不在当前数据范围")

    granting = [
        binding for binding in target.platform_bindings + target.institution_bindings
        if body.permissionCode in binding.permission_codes
    ]
    allowed = True
    reason = "ALLOWED"
    if target.user.yn != 1:
        allowed = False
        reason = "ACCOUNT_DISABLED"
    elif not granting:
        allowed = False
        reason = "NO_PERMISSION"
    elif body.campusId is not None and not _scope_contains(db, target, "campus", body.campusId):
        allowed = False
        reason = "OUT_OF_SCOPE"
    elif body.deptId is not None and not _scope_contains(db, target, "department", body.deptId):
        allowed = False
        reason = "OUT_OF_SCOPE"

    return {
        "allowed": allowed,
        "reason": reason,
        "permissionCode": body.permissionCode,
        "targetUserId": body.targetUserId,
        "targetNickname": target.user.nickname,
        "institutionId": target.institution_id,
        "permissions": sorted(target.permissions),
        "scopeNodes": [{"type": node_type, "id": node_id} for node_type, node_id in sorted(target.scope_nodes)],
        "grantingRoles": [
            {"roleCode": binding.role_code, "roleName": binding.role_name, "scopeType": binding.scope_type}
            for binding in granting
        ],
    }


def _scope_contains(db: Session, target: RbacContext, scope_type: str, scope_node_id: int) -> bool:
    if target.platform_scope:
        return True
    if ("institution", target.institution_id or 0) in target.scope_nodes:
        return True
    if (scope_type, scope_node_id) in target.scope_nodes:
        return True
    if scope_type == "department" and target.institution_id is not None:
        dept = db.get(OrgDepartment, scope_node_id)
        if dept and dept.institution_id == target.institution_id:
            if dept.campus_id is not None and ("campus", dept.campus_id) in target.scope_nodes:
                return True
    return False


def assign_roles(
    db: Session,
    caller: RbacContext,
    target_user_id: int,
    requested_institution_id: int | None,
    body: RbacAssignmentRequest,
) -> dict:
    require_permission(caller, "user:role:assign")
    target_user = get_user(db, target_user_id)
    target_institution_id = requested_institution_id
    if target_institution_id is None:
        profiles = active_profiles(db, target_user_id)
        if len(profiles) == 1:
            target_institution_id = profiles[0].institution_id
        elif len(profiles) > 1:
            raise forbidden("INSTITUTION_CONTEXT_REQUIRED", "目标用户有多个机构，必须提供 institutionId")
        else:
            raise not_found("USER_NOT_FOUND", "用户没有机构任职")
    ensure_same_institution(caller, target_institution_id)
    profile = get_staff_profile(db, target_user_id, target_institution_id)
    if profile is None:
        raise not_found("USER_NOT_FOUND", "用户在该机构不存在")

    target = resolve_context(db, target_user_id, institution_id=target_institution_id, require_active=False)
    if not can_inspect_target(caller, target):
        raise forbidden("DATA_SCOPE_DENIED", "目标用户不在当前数据范围")

    role_items = []
    for item in body.roles:
        role = db.scalar(select(OrgStaffRole).where(
            OrgStaffRole.institution_id == target_institution_id,
            OrgStaffRole.role_code == item.roleCode,
            OrgStaffRole.yn == 1,
        ))
        if role is None:
            raise not_found("ROLE_NOT_FOUND", f"角色不存在：{item.roleCode}")
        if item.dataScopeType == "campus":
            campus = db.get(OrgCampus, item.scopeNodeId)
            if campus is None or campus.institution_id != target_institution_id:
                raise unprocessable("ORG_SCOPE_MISMATCH", "校区不属于目标机构")
        if item.dataScopeType == "department":
            dept = db.get(OrgDepartment, item.scopeNodeId)
            if dept is None or dept.institution_id != target_institution_id:
                raise unprocessable("ORG_SCOPE_MISMATCH", "部门不属于目标机构")
        validate_assignment(
            db, caller, institution_id=target_institution_id, role=role,
            scope_type=item.dataScopeType, scope_node_id=item.scopeNodeId,
        )
        role_items.append((item, role))

    primary_role = next(role for item, role in role_items if item.primary)
    current_bindings = load_institution_bindings(db, target_user_id, target_institution_id)
    if any(binding.role_code == "institution_admin" for binding in current_bindings):
        if not any(role.role_code == "institution_admin" for _, role in role_items):
            ensure_institution_admin_remains(db, target_institution_id, exclude_user_id=target_user_id)

    now = local_now()
    db.execute(delete(SysUserRole).where(
        SysUserRole.user_id == target_user_id,
        SysUserRole.role_type == "institution",
        SysUserRole.institution_id == target_institution_id,
    ))
    for item, role in role_items:
        db.add(SysUserRole(
            user_id=target_user_id,
            role_type="institution",
            role_id=role.id,
            institution_id=target_institution_id,
            scope_node_type=item.dataScopeType,
            scope_node_id=item.scopeNodeId,
            yn=1,
            granted_by=caller.user_id,
            granted_at=now,
            created_at=now,
            updated_at=now,
        ))
    profile.staff_role_id = primary_role.id
    profile.updated_at = now
    _write_audit(
        db,
        operator_user_id=caller.user_id,
        action="RBAC_ROLES_ASSIGNED",
        resource_type="user",
        resource_id=target_user_id,
        institution_id=target_institution_id,
        campus_id=profile.campus_id,
        dept_id=profile.dept_id,
        target_user_id=target_user_id,
        detail={"目标用户": target_user.nickname, "主岗位": primary_role.role_name, "角色数": len(role_items)},
    )
    db.commit()
    return user_permissions(db, caller, target_user_id, target_institution_id)


def _write_audit(
    db: Session,
    *,
    operator_user_id: int,
    action: str,
    resource_type: str,
    resource_id: int | None,
    institution_id: int | None,
    campus_id: int | None,
    dept_id: int | None,
    target_user_id: int | None,
    detail: dict,
) -> None:
    now = local_now()
    db.add(SysAuditLog(
        occurred_at=now,
        operator_user_id=operator_user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        institution_id=institution_id,
        campus_id=campus_id,
        dept_id=dept_id,
        target_user_id=target_user_id,
        result="success",
        error_code=None,
        request_id=new_request_id(),
        ip=None,
        user_agent=None,
        detail_json=json.dumps(detail, ensure_ascii=False),
        created_at=now,
    ))
