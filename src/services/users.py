from __future__ import annotations

from typing import Iterable

from sqlalchemy import and_, delete, exists, func, or_, select
from sqlalchemy.orm import Session

from ..errors import bad_request, conflict, forbidden, not_found, unprocessable
from ..models import (
    OrgCampus,
    OrgDepartment,
    OrgInstitution,
    OrgStaffRole,
    StaffProfile,
    SysPlatformRole,
    SysUser,
    SysUserRole,
)
from ..schemas import (
    InstitutionRoleAssignment,
    InstitutionUserCreate,
    InstitutionUserUpdate,
    PlatformRoleAssignment,
    PlatformUserCreate,
    PlatformUserUpdate,
    RoleAssignmentItem,
)
from ..utils import local_now
from .audit import write_audit
from .authz import (
    AuthContext,
    active_memberships,
    all_staff_profiles,
    count_active_institution_admins,
    count_active_platform_admins,
    ensure_institution_admin_remains,
    ensure_org_assignment,
    ensure_platform_admin_remains,
    get_institution_role,
    get_user,
    load_institution_bindings,
    load_platform_bindings,
    require_scope,
    scope_allows_user,
    validate_role_assignable,
)
from .serializers import user_payload


def _check_contact(db: Session, mobile: str | None, email: str | None, exclude_user_id: int | None = None) -> None:
    if mobile:
        query = select(SysUser.id).where(SysUser.mobile == mobile)
        if exclude_user_id is not None:
            query = query.where(SysUser.id != exclude_user_id)
        if db.scalar(query) is not None:
            raise conflict("DUPLICATE_MOBILE", "手机号已存在")
    if email:
        query = select(SysUser.id).where(SysUser.email == email)
        if exclude_user_id is not None:
            query = query.where(SysUser.id != exclude_user_id)
        if db.scalar(query) is not None:
            raise conflict("DUPLICATE_EMAIL", "邮箱已存在")


def _check_staff_no(db: Session, institution_id: int, staff_no: str, exclude_user_id: int | None = None) -> None:
    query = select(StaffProfile.id).where(
        StaffProfile.institution_id == institution_id,
        StaffProfile.staff_no == staff_no,
    )
    if exclude_user_id is not None:
        query = query.join(SysUser, SysUser.id == StaffProfile.user_id).where(SysUser.id != exclude_user_id)
    if db.scalar(query) is not None:
        raise conflict("DUPLICATE_STAFF_NO", "职员编号已存在")


def _generate_staff_no(db: Session, institution_id: int) -> str:
    institution = db.get(OrgInstitution, institution_id)
    prefix = institution.institution_code if institution else "STAFF"
    for sequence in range(1, 10000):
        candidate = f"{prefix}{sequence:04d}"
        if db.scalar(
            select(StaffProfile.id).where(
                StaffProfile.institution_id == institution_id,
                StaffProfile.staff_no == candidate,
            )
        ) is None:
            return candidate
    raise bad_request("STAFF_NO_GENERATION_FAILED", "职员编号生成失败")


def _scope_condition(context: AuthContext, institution_id: int):
    if context.platform_scope:
        return None
    if context.institution_id != institution_id:
        raise forbidden("DATA_SCOPE_DENIED", "目标机构不在当前数据范围")
    if ("institution", institution_id) in context.scope_nodes:
        return None
    conditions = []
    for node_type, node_id in context.scope_nodes:
        if node_type == "campus":
            conditions.append(StaffProfile.campus_id == node_id)
        elif node_type == "department":
            conditions.append(StaffProfile.dept_id == node_id)
        elif node_type == "self":
            conditions.append(SysUser.id == context.user_id)
    return or_(*conditions) if conditions else SysUser.id == context.user_id


def get_staff_profile(db: Session, user_id: int, institution_id: int, *, include_disabled: bool = True) -> StaffProfile | None:
    query = select(StaffProfile).where(
        StaffProfile.user_id == user_id,
        StaffProfile.institution_id == institution_id,
    )
    if not include_disabled:
        query = query.where(StaffProfile.yn == 1)
    return db.scalar(query)


def list_institution_users(
    db: Session,
    context: AuthContext,
    institution_id: int,
    *,
    q: str | None,
    role_code: str | None,
    status: str | None,
    campus_id: int | None,
    dept_id: int | None,
    offset: int,
    limit: int,
) -> tuple[list[dict], int]:
    query = select(SysUser, StaffProfile).join(StaffProfile, StaffProfile.user_id == SysUser.id).where(
        StaffProfile.institution_id == institution_id,
    )
    scope_condition = _scope_condition(context, institution_id)
    conditions = []
    if scope_condition is not None:
        conditions.append(scope_condition)
    if q:
        like = f"%{q}%"
        conditions.append(or_(
            SysUser.nickname.like(like),
            SysUser.real_name.like(like),
            SysUser.mobile.like(like),
            SysUser.email.like(like),
            StaffProfile.staff_no.like(like),
        ))
    if campus_id is not None:
        conditions.append(StaffProfile.campus_id == campus_id)
    if dept_id is not None:
        conditions.append(StaffProfile.dept_id == dept_id)
    if status == "active":
        conditions.extend([SysUser.yn == 1, StaffProfile.yn == 1])
    elif status == "membership":
        conditions.extend([SysUser.yn == 1, StaffProfile.yn == 0])
    elif status == "disabled":
        conditions.append(SysUser.yn == 0)
    if role_code:
        role = get_institution_role(db, institution_id, role_code)
        conditions.append(
            exists(
                select(SysUserRole.id).where(
                    SysUserRole.user_id == SysUser.id,
                    SysUserRole.role_type == "institution",
                    SysUserRole.role_id == role.id,
                    SysUserRole.institution_id == institution_id,
                    SysUserRole.yn == 1,
                )
            )
        )
    if conditions:
        query = query.where(and_(*conditions))
    total = int(db.scalar(select(func.count()).select_from(query.subquery())) or 0)
    rows = db.execute(
        query.order_by(SysUser.created_at.desc(), SysUser.id.desc()).offset(offset).limit(limit)
    ).all()
    items = [user_payload(db, user, context=context, institution_id=institution_id) for user, _profile in rows]
    return items, total


def get_institution_user(db: Session, context: AuthContext, institution_id: int, user_id: int) -> dict:
    profile = get_staff_profile(db, user_id, institution_id)
    if profile is None:
        raise not_found("USER_NOT_FOUND", "用户在该机构不存在")
    user = get_user(db, user_id)
    if not scope_allows_user(context, institution_id, profile.campus_id, profile.dept_id, user_id):
        raise forbidden("DATA_SCOPE_DENIED", "用户不在当前数据范围")
    return user_payload(db, user, context=context, institution_id=institution_id)


def _validate_role_items(
    db: Session,
    context: AuthContext,
    institution_id: int,
    items: Iterable[RoleAssignmentItem],
) -> list[tuple[RoleAssignmentItem, OrgStaffRole]]:
    result = []
    for item in items:
        role = get_institution_role(db, institution_id, item.roleCode)
        if item.dataScopeType == "institution" and item.scopeNodeId != institution_id:
            raise unprocessable("ORG_SCOPE_MISMATCH", "机构范围节点必须为目标机构")
        if item.dataScopeType == "campus":
            campus = db.get(OrgCampus, item.scopeNodeId)
            if campus is None or campus.institution_id != institution_id:
                raise unprocessable("ORG_SCOPE_MISMATCH", "校区不属于目标机构")
        if item.dataScopeType == "department":
            dept = db.get(OrgDepartment, item.scopeNodeId)
            if dept is None or dept.institution_id != institution_id:
                raise unprocessable("ORG_SCOPE_MISMATCH", "部门不属于目标机构")
        scope_order = {"self": 0, "department": 1, "campus": 2, "institution": 3}
        if scope_order[item.dataScopeType] > scope_order.get(role.data_scope_type or "self", 0):
            raise unprocessable("ROLE_SCOPE_EXCEEDED", "目标范围超过角色允许范围")
        validate_role_assignable(
            db,
            context,
            institution_id=institution_id,
            role=role,
            target_scope_type=item.dataScopeType,
            target_scope_id=item.scopeNodeId,
        )
        result.append((item, role))
    if sum(1 for item, _ in result if item.primary) != 1:
        raise unprocessable("PRIMARY_ROLE_REQUIRED", "必须恰好指定一个主岗位角色")
    return result


def create_institution_user(
    db: Session,
    context: AuthContext,
    institution_id: int,
    payload: InstitutionUserCreate,
) -> dict:
    campus, dept = ensure_org_assignment(db, institution_id, payload.campusId, payload.deptId)
    role_items = _validate_role_items(db, context, institution_id, payload.roles)
    _check_contact(db, payload.mobile, payload.email)
    staff_no = payload.staffNo or _generate_staff_no(db, institution_id)
    _check_staff_no(db, institution_id, staff_no)
    now = local_now()
    user = SysUser(
        nickname=payload.nickname,
        real_name=payload.realName,
        mobile=payload.mobile,
        email=payload.email,
        gender=payload.gender,
        avatar_url=None,
        birthday=payload.birthday,
        yn=1,
        last_login_at=None,
        created_at=now,
        updated_at=now,
    )
    db.add(user)
    db.flush()
    primary_role = next(role for item, role in role_items if item.primary)
    profile = StaffProfile(
        user_id=user.id,
        institution_id=institution_id,
        campus_id=campus.id if campus else None,
        dept_id=dept.id if dept else None,
        staff_no=staff_no,
        staff_role_id=primary_role.id,
        teacher_intro=payload.teacherIntro,
        yn=1,
        created_at=now,
        updated_at=now,
    )
    db.add(profile)
    for item, role in role_items:
        db.add(SysUserRole(
            user_id=user.id,
            role_type="institution",
            role_id=role.id,
            institution_id=institution_id,
            scope_node_type=item.dataScopeType,
            scope_node_id=item.scopeNodeId,
            yn=1,
            granted_by=context.user_id,
            granted_at=now,
            created_at=now,
            updated_at=now,
        ))
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="USER_CREATED",
        resource_type="user",
        resource_id=user.id,
        institution_id=institution_id,
        campus_id=profile.campus_id,
        dept_id=profile.dept_id,
        target_user_id=user.id,
        detail={"目标用户": user.nickname, "主岗位": primary_role.role_name, "角色数": len(role_items)},
    )
    db.commit()
    db.refresh(user)
    return user_payload(db, user, context=context, institution_id=institution_id)


def create_platform_user(db: Session, context: AuthContext, payload: PlatformUserCreate) -> dict:
    _check_contact(db, payload.mobile, payload.email)
    now = local_now()
    user = SysUser(
        nickname=payload.nickname,
        real_name=payload.realName,
        mobile=payload.mobile,
        email=payload.email,
        gender=payload.gender,
        avatar_url=None,
        birthday=payload.birthday,
        yn=1,
        last_login_at=None,
        created_at=now,
        updated_at=now,
    )
    db.add(user)
    db.flush()
    if payload.userType == "platform_operator":
        for role_code in payload.platformRoleCodes:
            role = db.scalar(
                select(SysPlatformRole).where(
                    SysPlatformRole.role_code == role_code,
                    SysPlatformRole.yn == 1,
                )
            )
            if role is None:
                raise not_found("ROLE_NOT_FOUND", f"平台角色不存在：{role_code}")
            db.add(SysUserRole(
                user_id=user.id,
                role_type="platform",
                role_id=role.id,
                institution_id=None,
                scope_node_type="platform",
                scope_node_id=0,
                yn=1,
                granted_by=context.user_id,
                granted_at=now,
                created_at=now,
                updated_at=now,
            ))
    else:
        if payload.institutionId is None or payload.roleCode is None:
            raise unprocessable("VALIDATION_ERROR", "机构管理员必须指定机构与角色")
        institution = db.get(OrgInstitution, payload.institutionId)
        if institution is None or institution.yn != 1:
            raise not_found("INSTITUTION_NOT_FOUND", "机构不存在或已停用")
        role = get_institution_role(db, payload.institutionId, payload.roleCode)
        if role.role_code != "institution_admin":
            raise unprocessable("ROLE_SCOPE_EXCEEDED", "机构管理员必须使用 institution_admin 角色")
        staff_no = _generate_staff_no(db, payload.institutionId)
        db.add(StaffProfile(
            user_id=user.id,
            institution_id=payload.institutionId,
            campus_id=None,
            dept_id=None,
            staff_no=staff_no,
            staff_role_id=role.id,
            teacher_intro=None,
            yn=1,
            created_at=now,
            updated_at=now,
        ))
        db.add(SysUserRole(
            user_id=user.id,
            role_type="institution",
            role_id=role.id,
            institution_id=payload.institutionId,
            scope_node_type="institution",
            scope_node_id=payload.institutionId,
            yn=1,
            granted_by=context.user_id,
            granted_at=now,
            created_at=now,
            updated_at=now,
        ))
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="USER_CREATED",
        resource_type="user",
        resource_id=user.id,
        institution_id=payload.institutionId,
        target_user_id=user.id,
        detail={"目标用户": user.nickname, "用户类型": payload.userType},
    )
    db.commit()
    db.refresh(user)
    return user_payload(db, user, context=context, institution_id=payload.institutionId)


def update_institution_user(
    db: Session,
    context: AuthContext,
    institution_id: int,
    user_id: int,
    payload: InstitutionUserUpdate,
) -> dict:
    profile = get_staff_profile(db, user_id, institution_id)
    if profile is None:
        raise not_found("USER_NOT_FOUND", "用户在该机构不存在")
    user = get_user(db, user_id)
    if not scope_allows_user(context, institution_id, profile.campus_id, profile.dept_id, user_id):
        raise forbidden("DATA_SCOPE_DENIED", "用户不在当前数据范围")
    _check_contact(db, payload.mobile, payload.email, exclude_user_id=user_id)
    if payload.staffNo and payload.staffNo != profile.staff_no:
        _check_staff_no(db, institution_id, payload.staffNo, exclude_user_id=user_id)
        profile.staff_no = payload.staffNo
    if payload.campusId is not None or payload.deptId is not None or "campusId" in payload.model_fields_set or "deptId" in payload.model_fields_set:
        campus_id = payload.campusId if "campusId" in payload.model_fields_set else profile.campus_id
        dept_id = payload.deptId if "deptId" in payload.model_fields_set else profile.dept_id
        campus, dept = ensure_org_assignment(db, institution_id, campus_id, dept_id)
        profile.campus_id = campus.id if campus else None
        profile.dept_id = dept.id if dept else None
        # Keep campus/department-scoped bindings aligned with the new org node.
        bindings = db.scalars(
            select(SysUserRole).where(
                SysUserRole.user_id == user_id,
                SysUserRole.role_type == "institution",
                SysUserRole.institution_id == institution_id,
                SysUserRole.yn == 1,
            )
        ).all()
        for binding in bindings:
            if binding.scope_node_type == "campus" and profile.campus_id is not None:
                binding.scope_node_id = profile.campus_id
            elif binding.scope_node_type == "department" and profile.dept_id is not None:
                binding.scope_node_id = profile.dept_id
    for field in ("nickname", "realName", "mobile", "email", "gender", "birthday"):
        value = getattr(payload, field)
        if field in payload.model_fields_set:
            setattr(user, field_map(field), value)
    if "teacherIntro" in payload.model_fields_set:
        profile.teacher_intro = payload.teacherIntro
    now = local_now()
    user.updated_at = now
    profile.updated_at = now
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="USER_UPDATED",
        resource_type="user",
        resource_id=user.id,
        institution_id=institution_id,
        campus_id=profile.campus_id,
        dept_id=profile.dept_id,
        target_user_id=user.id,
        detail={"目标用户": user.nickname},
    )
    db.commit()
    return user_payload(db, user, context=context, institution_id=institution_id)


def field_map(field: str) -> str:
    return {
        "realName": "real_name",
        "nickname": "nickname",
    }.get(field, field)


def update_platform_user(db: Session, context: AuthContext, user_id: int, payload: PlatformUserUpdate) -> dict:
    user = get_user(db, user_id)
    _check_contact(db, payload.mobile, payload.email, exclude_user_id=user_id)
    for field in ("nickname", "realName", "mobile", "email", "gender", "birthday"):
        if field in payload.model_fields_set:
            setattr(user, field_map(field), getattr(payload, field))
    user.updated_at = local_now()
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="USER_UPDATED",
        resource_type="user",
        resource_id=user.id,
        target_user_id=user.id,
        detail={"目标用户": user.nickname},
    )
    db.commit()
    return user_payload(db, user, context=context)


def disable_global_user(db: Session, context: AuthContext, user_id: int) -> dict:
    user = get_user(db, user_id)
    if user.id == context.user_id:
        raise forbidden("CANNOT_DISABLE_SELF", "不能停用自己")
    platform_bindings = load_platform_bindings(db, user_id)
    if any(binding.role_code == "platform_admin" for binding in platform_bindings):
        ensure_platform_admin_remains(db, exclude_user_id=user.id)
    user.yn = 0
    user.updated_at = local_now()
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="USER_DISABLED",
        resource_type="user",
        resource_id=user.id,
        target_user_id=user.id,
        detail={"目标用户": user.nickname, "范围": "全局账号"},
    )
    db.commit()
    return user_payload(db, user, context=context)


def enable_global_user(db: Session, context: AuthContext, user_id: int) -> dict:
    user = db.get(SysUser, user_id)
    if user is None:
        raise not_found("USER_NOT_FOUND", "用户不存在")
    user.yn = 1
    user.updated_at = local_now()
    write_audit(db, operator_user_id=context.user_id, action="USER_ENABLED", resource_type="user", resource_id=user.id, target_user_id=user.id, detail={"目标用户": user.nickname})
    db.commit()
    return user_payload(db, user, context=context)


def disable_membership(db: Session, context: AuthContext, institution_id: int, user_id: int) -> dict:
    profile = get_staff_profile(db, user_id, institution_id)
    if profile is None:
        raise not_found("USER_NOT_FOUND", "用户在该机构不存在")
    if user_id == context.user_id:
        raise forbidden("CANNOT_DISABLE_SELF", "不能停用自己")
    user = get_user(db, user_id)
    if not scope_allows_user(context, institution_id, profile.campus_id, profile.dept_id, user_id):
        raise forbidden("DATA_SCOPE_DENIED", "用户不在当前数据范围")
    bindings = load_institution_bindings(db, user_id, institution_id)
    if any(binding.role_code == "institution_admin" for binding in bindings):
        ensure_institution_admin_remains(db, institution_id, exclude_user_id=user_id)
    profile.yn = 0
    profile.updated_at = local_now()
    for binding in db.scalars(
        select(SysUserRole).where(
            SysUserRole.user_id == user_id,
            SysUserRole.role_type == "institution",
            SysUserRole.institution_id == institution_id,
            SysUserRole.yn == 1,
        )
    ).all():
        binding.yn = 0
        binding.updated_at = local_now()
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="MEMBERSHIP_DISABLED",
        resource_type="user",
        resource_id=user.id,
        institution_id=institution_id,
        campus_id=profile.campus_id,
        dept_id=profile.dept_id,
        target_user_id=user.id,
        detail={"目标用户": user.nickname, "范围": "仅本机构任职"},
    )
    db.commit()
    return user_payload(db, user, context=context, institution_id=institution_id)


def enable_membership(db: Session, context: AuthContext, institution_id: int, user_id: int) -> dict:
    profile = get_staff_profile(db, user_id, institution_id)
    if profile is None:
        raise not_found("USER_NOT_FOUND", "用户在该机构不存在")
    if not scope_allows_user(context, institution_id, profile.campus_id, profile.dept_id, user_id):
        raise forbidden("DATA_SCOPE_DENIED", "用户不在当前数据范围")
    profile.yn = 1
    profile.updated_at = local_now()
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="MEMBERSHIP_ENABLED",
        resource_type="user",
        resource_id=user_id,
        institution_id=institution_id,
        campus_id=profile.campus_id,
        dept_id=profile.dept_id,
        target_user_id=user_id,
        detail={"目标用户": profile.user_id},
    )
    db.commit()
    user = get_user(db, user_id)
    return user_payload(db, user, context=context, institution_id=institution_id)


def replace_institution_roles(
    db: Session,
    context: AuthContext,
    institution_id: int,
    user_id: int,
    payload: InstitutionRoleAssignment,
) -> dict:
    profile = get_staff_profile(db, user_id, institution_id)
    if profile is None:
        raise not_found("USER_NOT_FOUND", "用户在该机构不存在")
    user = get_user(db, user_id)
    if not scope_allows_user(context, institution_id, profile.campus_id, profile.dept_id, user_id):
        raise forbidden("DATA_SCOPE_DENIED", "用户不在当前数据范围")
    role_items = _validate_role_items(db, context, institution_id, payload.roles)
    primary_role = next(role for item, role in role_items if item.primary)
    current_bindings = load_institution_bindings(db, user_id, institution_id)
    if any(binding.role_code == "institution_admin" for binding in current_bindings):
        if not any(role.role_code == "institution_admin" for _, role in role_items):
            ensure_institution_admin_remains(db, institution_id, exclude_user_id=user_id)
    now = local_now()
    db.execute(
        delete(SysUserRole).where(
            SysUserRole.user_id == user_id,
            SysUserRole.role_type == "institution",
            SysUserRole.institution_id == institution_id,
        )
    )
    for item, role in role_items:
        db.add(SysUserRole(
            user_id=user_id,
            role_type="institution",
            role_id=role.id,
            institution_id=institution_id,
            scope_node_type=item.dataScopeType,
            scope_node_id=item.scopeNodeId,
            yn=1,
            granted_by=context.user_id,
            granted_at=now,
            created_at=now,
            updated_at=now,
        ))
    profile.staff_role_id = primary_role.id
    profile.updated_at = now
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="USER_ROLE_GRANTED",
        resource_type="user",
        resource_id=user_id,
        institution_id=institution_id,
        campus_id=profile.campus_id,
        dept_id=profile.dept_id,
        target_user_id=user_id,
        detail={"目标用户": user.nickname, "主岗位": primary_role.role_name, "角色数": len(role_items)},
    )
    db.commit()
    return user_payload(db, user, context=context, institution_id=institution_id)


def replace_platform_roles(db: Session, context: AuthContext, user_id: int, payload: PlatformRoleAssignment) -> dict:
    user = get_user(db, user_id)
    roles = []
    for code in payload.platformRoleCodes:
        role = db.scalar(select(SysPlatformRole).where(SysPlatformRole.role_code == code, SysPlatformRole.yn == 1))
        if role is None:
            raise not_found("ROLE_NOT_FOUND", f"平台角色不存在：{code}")
        roles.append(role)
    current = load_platform_bindings(db, user_id)
    if any(binding.role_code == "platform_admin" for binding in current) and not any(role.role_code == "platform_admin" for role in roles):
        ensure_platform_admin_remains(db, exclude_user_id=user_id)
    now = local_now()
    db.execute(
        delete(SysUserRole).where(
            SysUserRole.user_id == user_id,
            SysUserRole.role_type == "platform",
        )
    )
    for role in roles:
        db.add(SysUserRole(
            user_id=user_id,
            role_type="platform",
            role_id=role.id,
            institution_id=None,
            scope_node_type="platform",
            scope_node_id=0,
            yn=1,
            granted_by=context.user_id,
            granted_at=now,
            created_at=now,
            updated_at=now,
        ))
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="USER_ROLE_GRANTED",
        resource_type="user",
        resource_id=user_id,
        target_user_id=user_id,
        detail={"目标用户": user.nickname, "平台角色": payload.platformRoleCodes},
    )
    db.commit()
    return user_payload(db, user, context=context)


def list_platform_users(
    db: Session,
    context: AuthContext,
    *,
    q: str | None,
    user_type: str | None,
    offset: int,
    limit: int,
) -> tuple[list[dict], int]:
    platform_exists = exists(
        select(SysUserRole.id).where(
            SysUserRole.user_id == SysUser.id,
            SysUserRole.role_type == "platform",
            SysUserRole.yn == 1,
        )
    )
    operator_exists = exists(
        select(SysUserRole.id)
        .join(SysPlatformRole, SysPlatformRole.id == SysUserRole.role_id)
        .where(
            SysUserRole.user_id == SysUser.id,
            SysUserRole.role_type == "platform",
            SysUserRole.yn == 1,
            SysPlatformRole.role_code == "platform_operator",
            SysPlatformRole.yn == 1,
        )
    )
    admin_exists = exists(
        select(SysUserRole.id)
        .join(OrgStaffRole, OrgStaffRole.id == SysUserRole.role_id)
        .where(
            SysUserRole.user_id == SysUser.id,
            SysUserRole.role_type == "institution",
            SysUserRole.yn == 1,
            OrgStaffRole.role_code == "institution_admin",
        )
    )
    conditions = [or_(platform_exists, admin_exists)]
    if q:
        like = f"%{q}%"
        conditions.append(or_(SysUser.nickname.like(like), SysUser.email.like(like), SysUser.mobile.like(like)))
    if user_type == "platform_operator":
        conditions.append(operator_exists)
    elif user_type == "institution_admin":
        conditions.append(admin_exists)
    query = select(SysUser).where(and_(*conditions))
    total = int(db.scalar(select(func.count()).select_from(query.subquery())) or 0)
    users = list(db.scalars(query.order_by(SysUser.created_at.desc(), SysUser.id.desc()).offset(offset).limit(limit)).all())
    return [user_payload(db, user, context=context) for user in users], total


def get_platform_user(db: Session, context: AuthContext, user_id: int) -> dict:
    user = get_user(db, user_id)
    return user_payload(db, user, context=context)
