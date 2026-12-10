from __future__ import annotations

from dataclasses import dataclass, field

from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session

from ..errors import forbidden, not_found, unprocessable
from ..utils import mask_email, mask_mobile
from .models import (
    OrgCampus,
    OrgDepartment,
    OrgInstitution,
    OrgRolePermission,
    OrgStaffRole,
    StaffProfile,
    StudentProfile,
    SysPermission,
    SysPlatformRole,
    SysPlatformRolePermission,
    SysUser,
    SysUserRole,
)

SCOPE_LABELS = {
    "platform": "平台全部",
    "institution": "本机构",
    "campus": "本校区",
    "department": "本部门",
    "self": "仅本人",
}


@dataclass(frozen=True)
class RbacBinding:
    id: int
    role_id: int
    role_type: str
    role_code: str
    role_name: str
    scope_type: str
    scope_node_id: int
    permission_codes: frozenset[str]
    data_scope_type: str | None = None


@dataclass
class RbacContext:
    user: SysUser
    platform_bindings: list[RbacBinding] = field(default_factory=list)
    institution_bindings: list[RbacBinding] = field(default_factory=list)
    institution_id: int | None = None
    permissions: set[str] = field(default_factory=set)
    scope_nodes: set[tuple[str, int]] = field(default_factory=set)
    platform_scope: bool = False
    primary_profile: StaffProfile | None = None
    is_learner: bool = False

    @property
    def user_id(self) -> int:
        return self.user.id

    @property
    def platform_role_codes(self) -> set[str]:
        return {binding.role_code for binding in self.platform_bindings}

    @property
    def is_platform_admin(self) -> bool:
        return "platform_admin" in self.platform_role_codes

    def can(self, permission: str) -> bool:
        return permission in self.permissions

    def can_see_sensitive(self) -> bool:
        return self.can("user:sensitive:read") or self.is_platform_admin

    def masking_mobile(self, value: str | None) -> str | None:
        return value if self.can_see_sensitive() else mask_mobile(value)

    def masking_email(self, value: str | None) -> str | None:
        return value if self.can_see_sensitive() else mask_email(value)


def get_user(db: Session, user_id: int, *, require_active: bool = True) -> SysUser:
    user = db.get(SysUser, user_id)
    if user is None:
        raise not_found("USER_NOT_FOUND", "用户不存在")
    if require_active and user.yn != 1:
        raise forbidden("ACCOUNT_DISABLED", "账号已停用")
    return user


def active_profiles(db: Session, user_id: int) -> list[StaffProfile]:
    return list(
        db.scalars(
            select(StaffProfile).where(StaffProfile.user_id == user_id, StaffProfile.yn == 1).order_by(StaffProfile.id)
        ).all()
    )


def _role_permission_map(db: Session, role_ids: list[int], role_type: str) -> dict[int, set[str]]:
    if not role_ids:
        return {}
    if role_type == "platform":
        rows = db.execute(
            select(SysPlatformRolePermission.role_id, SysPermission.permission_code)
            .join(SysPermission, and_(SysPermission.id == SysPlatformRolePermission.permission_id, SysPermission.yn == 1))
            .where(SysPlatformRolePermission.role_id.in_(role_ids), SysPlatformRolePermission.yn == 1)
        ).all()
    else:
        rows = db.execute(
            select(OrgRolePermission.role_id, SysPermission.permission_code)
            .join(SysPermission, and_(SysPermission.id == OrgRolePermission.permission_id, SysPermission.yn == 1))
            .where(OrgRolePermission.role_id.in_(role_ids), OrgRolePermission.yn == 1)
        ).all()
    result = {role_id: set() for role_id in role_ids}
    for role_id, code in rows:
        result.setdefault(role_id, set()).add(code)
    return result


def load_platform_bindings(db: Session, user_id: int) -> list[RbacBinding]:
    rows = db.execute(
        select(SysUserRole, SysPlatformRole)
        .join(SysPlatformRole, and_(SysPlatformRole.id == SysUserRole.role_id, SysPlatformRole.yn == 1))
        .where(SysUserRole.user_id == user_id, SysUserRole.role_type == "platform", SysUserRole.yn == 1)
    ).all()
    if not rows:
        return []
    permission_map = _role_permission_map(db, [role.id for _, role in rows], "platform")
    return [
        RbacBinding(
            id=user_role.id,
            role_id=role.id,
            role_type="platform",
            role_code=role.role_code,
            role_name=role.role_name,
            scope_type=user_role.scope_node_type,
            scope_node_id=user_role.scope_node_id,
            permission_codes=frozenset(permission_map.get(role.id, set())),
            data_scope_type="platform",
        )
        for user_role, role in rows
    ]


def load_institution_bindings(db: Session, user_id: int, institution_id: int) -> list[RbacBinding]:
    rows = db.execute(
        select(SysUserRole, OrgStaffRole)
        .join(OrgStaffRole, and_(OrgStaffRole.id == SysUserRole.role_id, OrgStaffRole.yn == 1))
        .where(
            SysUserRole.user_id == user_id,
            SysUserRole.role_type == "institution",
            SysUserRole.institution_id == institution_id,
            SysUserRole.yn == 1,
        )
    ).all()
    if not rows:
        return []
    permission_map = _role_permission_map(db, [role.id for _, role in rows], "institution")
    return [
        RbacBinding(
            id=user_role.id,
            role_id=role.id,
            role_type="institution",
            role_code=role.role_code,
            role_name=role.role_name,
            scope_type=user_role.scope_node_type,
            scope_node_id=user_role.scope_node_id,
            permission_codes=frozenset(permission_map.get(role.id, set())),
            data_scope_type=role.data_scope_type,
        )
        for user_role, role in rows
    ]


def has_student_profile(db: Session, user_id: int) -> bool:
    return bool(db.scalar(
        select(func.count()).select_from(StudentProfile).where(
            StudentProfile.user_id == user_id,
            StudentProfile.yn == 1,
        )
    ))


def resolve_context(
    db: Session,
    user_id: int,
    *,
    institution_id: int | None = None,
    require_active: bool = True,
    require_institution: bool = False,
) -> RbacContext:
    user = get_user(db, user_id, require_active=require_active)
    platform_bindings = load_platform_bindings(db, user_id)
    platform_scope = any(binding.scope_type == "platform" for binding in platform_bindings)
    profiles = active_profiles(db, user_id)

    resolved_institution_id = institution_id
    if resolved_institution_id is None:
        if len(profiles) == 1:
            resolved_institution_id = profiles[0].institution_id
        elif len(profiles) > 1 and require_institution:
            raise forbidden("INSTITUTION_CONTEXT_REQUIRED", "多机构用户必须提供 X-Institution-Id")
        elif not profiles and require_institution and not platform_scope:
            raise forbidden("INSTITUTION_CONTEXT_REQUIRED", "缺少机构上下文")

    institution_bindings: list[RbacBinding] = []
    primary_profile = next(
        (profile for profile in profiles if profile.institution_id == resolved_institution_id),
        profiles[0] if profiles else None,
    )
    if resolved_institution_id is not None:
        membership = next((profile for profile in profiles if profile.institution_id == resolved_institution_id), None)
        if membership is None and not platform_scope:
            if has_student_profile(db, user_id):
                raise forbidden("PERMISSION_DENIED", "学员没有任何管理权限点")
            raise forbidden("MEMBERSHIP_DISABLED", "当前机构任职不存在或已停用")
        if membership is not None or platform_scope:
            institution_bindings = load_institution_bindings(db, user_id, resolved_institution_id)
            primary_profile = membership

    permissions: set[str] = set()
    scope_nodes: set[tuple[str, int]] = {("self", user_id)}
    for binding in platform_bindings:
        permissions.update(binding.permission_codes)
    for binding in institution_bindings:
        permissions.update(binding.permission_codes)
    if platform_scope:
        scope_nodes.add(("platform", 0))
    for binding in platform_bindings + institution_bindings:
        scope_nodes.add((binding.scope_type, binding.scope_node_id))

    if user.yn != 1:
        permissions = set()

    return RbacContext(
        user=user,
        platform_bindings=platform_bindings,
        institution_bindings=institution_bindings,
        institution_id=resolved_institution_id,
        permissions=permissions,
        scope_nodes=scope_nodes,
        platform_scope=platform_scope,
        primary_profile=primary_profile,
        is_learner=has_student_profile(db, user_id),
    )


def require_permission(context: RbacContext, permission: str) -> None:
    if not context.can(permission):
        raise forbidden("PERMISSION_DENIED", "当前身份没有该操作权限")


def permission_catalog(db: Session, context: RbacContext) -> list[SysPermission]:
    rows = list(db.scalars(select(SysPermission).where(SysPermission.yn == 1).order_by(SysPermission.id)).all())
    if context.is_platform_admin:
        return rows
    if "platform_operator" in context.platform_role_codes:
        return [row for row in rows if row.assignable == 1]
    return [row for row in rows if row.assignable == 1 and row.permission_code in context.permissions]


def role_permissions(db: Session, role_type: str, role_id: int) -> list[SysPermission]:
    if role_type == "platform":
        rows = db.execute(
            select(SysPermission)
            .join(SysPlatformRolePermission, SysPlatformRolePermission.permission_id == SysPermission.id)
            .where(SysPlatformRolePermission.role_id == role_id, SysPlatformRolePermission.yn == 1, SysPermission.yn == 1)
            .order_by(SysPermission.id)
        ).scalars().all()
    else:
        rows = db.execute(
            select(SysPermission)
            .join(OrgRolePermission, OrgRolePermission.permission_id == SysPermission.id)
            .where(OrgRolePermission.role_id == role_id, OrgRolePermission.yn == 1, SysPermission.yn == 1)
            .order_by(SysPermission.id)
        ).scalars().all()
    return list(rows)


def can_inspect_target(caller: RbacContext, target: RbacContext) -> bool:
    if caller.platform_scope:
        return True
    if target.user_id == caller.user_id:
        return True
    if target.institution_id is None or caller.institution_id != target.institution_id:
        return False
    if ("institution", target.institution_id) in caller.scope_nodes:
        return True
    profile = target.primary_profile
    if profile and profile.campus_id is not None and ("campus", profile.campus_id) in caller.scope_nodes:
        return True
    if profile and profile.dept_id is not None and ("department", profile.dept_id) in caller.scope_nodes:
        return True
    return False


def ensure_same_institution(caller: RbacContext, institution_id: int) -> None:
    if caller.platform_scope:
        return
    if caller.institution_id != institution_id:
        raise forbidden("DATA_SCOPE_DENIED", "目标机构不在当前数据范围")


def get_institution_id(db: Session, caller: RbacContext, requested: int | None) -> int:
    if requested is not None:
        return requested
    if caller.institution_id is not None:
        return caller.institution_id
    if caller.platform_scope:
        first = db.scalar(select(OrgInstitution.id).where(OrgInstitution.yn == 1).order_by(OrgInstitution.id).limit(1))
        if first is None:
            raise not_found("INSTITUTION_NOT_FOUND", "没有可用机构")
        return int(first)
    raise forbidden("INSTITUTION_CONTEXT_REQUIRED", "缺少机构上下文")


def get_staff_profile(db: Session, user_id: int, institution_id: int) -> StaffProfile | None:
    return db.scalar(
        select(StaffProfile).where(
            StaffProfile.user_id == user_id,
            StaffProfile.institution_id == institution_id,
        )
    )


def validate_assignment(
    db: Session,
    caller: RbacContext,
    *,
    institution_id: int,
    role: OrgStaffRole,
    scope_type: str,
    scope_node_id: int,
) -> None:
    if role.institution_id != institution_id:
        raise unprocessable("ORG_SCOPE_MISMATCH", "角色不属于目标机构")
    if role.role_code == "institution_admin" and not caller.is_platform_admin:
        raise forbidden("ROLE_SCOPE_EXCEEDED", "只有平台管理员可以分配机构管理员角色")
    if role.role_code in {"campus_admin", "department_manager"} and not caller.is_platform_admin:
        # Institution managers may appoint campus/department managers; campus and
        # department managers may not grant peer management roles.
        caller_codes = {binding.role_code for binding in caller.institution_bindings}
        if "institution_admin" not in caller_codes:
            raise forbidden("ROLE_SCOPE_EXCEEDED", "只有机构管理员可以分配管理角色")
    codes = {row.permission_code for row in role_permissions(db, "institution", role.id)}
    rows = list(db.scalars(select(SysPermission).where(SysPermission.permission_code.in_(codes), SysPermission.yn == 1)).all()) if codes else []
    if any(row.assignable != 1 for row in rows):
        raise unprocessable("RESERVED_PERMISSION_NOT_ASSIGNABLE", "角色包含预留权限点")
    if not caller.is_platform_admin and not codes.issubset(caller.permissions):
        raise forbidden("ROLE_SCOPE_EXCEEDED", "不能分配超出自身权限的角色")
    scope_order = {"self": 0, "department": 1, "campus": 2, "institution": 3}
    if scope_order[scope_type] > scope_order.get(role.data_scope_type or "self", 0):
        raise unprocessable("ROLE_SCOPE_EXCEEDED", "目标范围超过角色允许范围")
    if caller.is_platform_admin:
        return
    ensure_same_institution(caller, institution_id)
    if scope_type == "institution" and ("institution", institution_id) not in caller.scope_nodes:
        raise forbidden("ROLE_SCOPE_EXCEEDED", "不能分配机构级数据范围")
    if scope_type == "campus" and ("institution", institution_id) not in caller.scope_nodes and ("campus", scope_node_id) not in caller.scope_nodes:
        raise forbidden("ROLE_SCOPE_EXCEEDED", "不能分配超出本校区的数据范围")
    if scope_type == "department":
        if ("institution", institution_id) in caller.scope_nodes or ("department", scope_node_id) in caller.scope_nodes:
            return
        dept = db.get(OrgDepartment, scope_node_id)
        if dept and dept.campus_id and ("campus", dept.campus_id) in caller.scope_nodes:
            return
        raise forbidden("ROLE_SCOPE_EXCEEDED", "不能分配超出本部门的数据范围")


def count_active_institution_admins(db: Session, institution_id: int, *, exclude_user_id: int | None = None) -> int:
    role = db.scalar(select(OrgStaffRole).where(
        OrgStaffRole.institution_id == institution_id,
        OrgStaffRole.role_code == "institution_admin",
    ))
    if role is None:
        return 0
    query = (
        select(func.count(func.distinct(SysUserRole.user_id)))
        .join(StaffProfile, and_(
            StaffProfile.user_id == SysUserRole.user_id,
            StaffProfile.institution_id == SysUserRole.institution_id,
            StaffProfile.yn == 1,
        ))
        .join(SysUser, SysUser.id == SysUserRole.user_id)
        .where(
            SysUserRole.role_type == "institution",
            SysUserRole.role_id == role.id,
            SysUserRole.institution_id == institution_id,
            SysUserRole.yn == 1,
            SysUser.yn == 1,
        )
    )
    if exclude_user_id is not None:
        query = query.where(SysUserRole.user_id != exclude_user_id)
    return int(db.scalar(query) or 0)


def ensure_institution_admin_remains(db: Session, institution_id: int, *, exclude_user_id: int | None = None) -> None:
    if count_active_institution_admins(db, institution_id, exclude_user_id=exclude_user_id) < 1:
        raise forbidden("LAST_ADMIN_PROTECTED", "每个机构至少保留一个启用的机构管理员")


def institution_name(db: Session, institution_id: int | None) -> str | None:
    if institution_id is None:
        return None
    institution = db.get(OrgInstitution, institution_id)
    return institution.institution_name if institution else None
