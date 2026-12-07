from __future__ import annotations

from dataclasses import dataclass, field
from typing import Iterable

from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session

from ..errors import forbidden, not_found, unprocessable
from ..models import (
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
from ..utils import mask_email, mask_mobile


@dataclass(frozen=True)
class RoleBinding:
    id: int
    role_type: str
    role_id: int
    role_code: str
    role_name: str
    institution_id: int | None
    scope_node_type: str
    scope_node_id: int
    permission_codes: frozenset[str]
    data_scope_type: str | None = None


@dataclass
class AuthContext:
    user_id: int
    nickname: str
    user: SysUser
    platform_bindings: list[RoleBinding] = field(default_factory=list)
    institution_bindings: list[RoleBinding] = field(default_factory=list)
    institution_id: int | None = None
    permissions: set[str] = field(default_factory=set)
    scope_nodes: set[tuple[str, int]] = field(default_factory=set)
    is_learner: bool = False
    platform_scope: bool = False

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

    def has_scope_node(self, node_type: str, node_id: int) -> bool:
        return self.platform_scope or (node_type, node_id) in self.scope_nodes

    def hide_mobile(self, mobile: str | None) -> str | None:
        return mobile if self.can_see_sensitive() else mask_mobile(mobile)

    def hide_email(self, email: str | None) -> str | None:
        return email if self.can_see_sensitive() else mask_email(email)


def get_user(db: Session, user_id: int) -> SysUser:
    user = db.get(SysUser, user_id)
    if user is None:
        raise not_found("USER_NOT_FOUND", "用户不存在")
    if user.yn != 1:
        raise forbidden("ACCOUNT_DISABLED", "账号已停用")
    return user


def _permission_map_for_platform_roles(db: Session, role_ids: Iterable[int]) -> dict[int, set[str]]:
    role_ids = list(role_ids)
    if not role_ids:
        return {}
    rows = db.execute(
        select(SysPlatformRolePermission.role_id, SysPermission.permission_code)
        .join(SysPermission, and_(SysPermission.id == SysPlatformRolePermission.permission_id, SysPermission.yn == 1))
        .where(SysPlatformRolePermission.role_id.in_(role_ids), SysPlatformRolePermission.yn == 1)
    ).all()
    result: dict[int, set[str]] = {role_id: set() for role_id in role_ids}
    for role_id, code in rows:
        result.setdefault(role_id, set()).add(code)
    return result


def _permission_map_for_institution_roles(db: Session, role_ids: Iterable[int]) -> dict[int, set[str]]:
    role_ids = list(role_ids)
    if not role_ids:
        return {}
    rows = db.execute(
        select(OrgRolePermission.role_id, SysPermission.permission_code)
        .join(SysPermission, and_(SysPermission.id == OrgRolePermission.permission_id, SysPermission.yn == 1))
        .where(OrgRolePermission.role_id.in_(role_ids), OrgRolePermission.yn == 1)
    ).all()
    result: dict[int, set[str]] = {role_id: set() for role_id in role_ids}
    for role_id, code in rows:
        result.setdefault(role_id, set()).add(code)
    return result


def load_platform_bindings(db: Session, user_id: int) -> list[RoleBinding]:
    rows = db.execute(
        select(SysUserRole, SysPlatformRole)
        .join(SysPlatformRole, and_(SysPlatformRole.id == SysUserRole.role_id, SysPlatformRole.yn == 1))
        .where(
            SysUserRole.user_id == user_id,
            SysUserRole.role_type == "platform",
            SysUserRole.yn == 1,
        )
    ).all()
    if not rows:
        return []
    permission_map = _permission_map_for_platform_roles(db, {row[1].id for row in rows})
    return [
        RoleBinding(
            id=user_role.id,
            role_type="platform",
            role_id=role.id,
            role_code=role.role_code,
            role_name=role.role_name,
            institution_id=None,
            scope_node_type=user_role.scope_node_type,
            scope_node_id=user_role.scope_node_id,
            permission_codes=frozenset(permission_map.get(role.id, set())),
            data_scope_type="platform",
        )
        for user_role, role in rows
    ]


def load_institution_bindings(db: Session, user_id: int, institution_id: int) -> list[RoleBinding]:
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
    permission_map = _permission_map_for_institution_roles(db, {row[1].id for row in rows})
    return [
        RoleBinding(
            id=user_role.id,
            role_type="institution",
            role_id=role.id,
            role_code=role.role_code,
            role_name=role.role_name,
            institution_id=role.institution_id,
            scope_node_type=user_role.scope_node_type,
            scope_node_id=user_role.scope_node_id,
            permission_codes=frozenset(permission_map.get(role.id, set())),
            data_scope_type=role.data_scope_type,
        )
        for user_role, role in rows
    ]


def active_memberships(db: Session, user_id: int) -> list[StaffProfile]:
    return list(
        db.scalars(
            select(StaffProfile).where(StaffProfile.user_id == user_id, StaffProfile.yn == 1)
        ).all()
    )


def all_staff_profiles(db: Session, user_id: int) -> list[StaffProfile]:
    return list(
        db.scalars(
            select(StaffProfile).where(StaffProfile.user_id == user_id).order_by(StaffProfile.id)
        ).all()
    )


def has_student_profile(db: Session, user_id: int) -> bool:
    return db.scalar(
        select(func.count()).select_from(StudentProfile).where(
            StudentProfile.user_id == user_id,
            StudentProfile.yn == 1,
        )
    ) > 0


def resolve_context(
    db: Session,
    user_id: int,
    *,
    institution_id: int | None = None,
    header_institution_id: int | None = None,
    require_institution: bool = False,
) -> AuthContext:
    user = get_user(db, user_id)
    platform_bindings = load_platform_bindings(db, user_id)
    platform_scope = any(binding.scope_node_type == "platform" for binding in platform_bindings)
    memberships = active_memberships(db, user_id)

    if institution_id is not None and header_institution_id is not None and institution_id != header_institution_id:
        raise forbidden("INSTITUTION_CONTEXT_MISMATCH", "路径机构与 X-Institution-Id 不一致")

    resolved_institution_id = institution_id or header_institution_id
    if resolved_institution_id is None and require_institution:
        if len(memberships) == 1:
            resolved_institution_id = memberships[0].institution_id
        elif len(memberships) > 1:
            raise forbidden("INSTITUTION_CONTEXT_REQUIRED", "多机构用户必须提供 X-Institution-Id")
        elif not platform_scope:
            raise forbidden("INSTITUTION_CONTEXT_REQUIRED", "缺少机构上下文")

    institution_bindings: list[RoleBinding] = []
    if resolved_institution_id is not None:
        membership = next(
            (item for item in memberships if item.institution_id == resolved_institution_id),
            None,
        )
        if membership is None and not platform_scope:
            if has_student_profile(db, user_id):
                raise forbidden("PERMISSION_DENIED", "学员没有任何管理权限点")
            raise forbidden("MEMBERSHIP_DISABLED", "当前机构任职不存在或已停用")
        if membership is not None:
            institution_bindings = load_institution_bindings(db, user_id, resolved_institution_id)
        elif platform_scope:
            institution_bindings = load_institution_bindings(db, user_id, resolved_institution_id)

    permissions: set[str] = set()
    scope_nodes: set[tuple[str, int]] = {("self", user_id)}
    for binding in platform_bindings:
        permissions.update(binding.permission_codes)
    for binding in institution_bindings:
        permissions.update(binding.permission_codes)
    if platform_scope:
        scope_nodes.add(("platform", 0))
    for binding in institution_bindings:
        scope_nodes.add((binding.scope_node_type, binding.scope_node_id))

    return AuthContext(
        user_id=user.id,
        nickname=user.nickname,
        user=user,
        platform_bindings=platform_bindings,
        institution_bindings=institution_bindings,
        institution_id=resolved_institution_id,
        permissions=permissions,
        scope_nodes=scope_nodes,
        is_learner=has_student_profile(db, user_id),
        platform_scope=platform_scope,
    )


def require_permission(context: AuthContext, permission: str) -> None:
    if not context.can(permission):
        raise forbidden("PERMISSION_DENIED", "当前身份没有该操作权限")


def require_scope(context: AuthContext, institution_id: int | None, campus_id: int | None = None, dept_id: int | None = None) -> None:
    if context.platform_scope:
        return
    if institution_id is None or institution_id != context.institution_id:
        raise forbidden("DATA_SCOPE_DENIED", "目标机构不在当前数据范围")
    if ("institution", institution_id) in context.scope_nodes:
        return
    if campus_id is not None and ("campus", campus_id) in context.scope_nodes:
        return
    if dept_id is not None and ("department", dept_id) in context.scope_nodes:
        return
    raise forbidden("DATA_SCOPE_DENIED", "目标不在当前数据范围")


def scope_allows_user(context: AuthContext, institution_id: int | None, campus_id: int | None, dept_id: int | None, user_id: int) -> bool:
    if context.platform_scope:
        return True
    if institution_id != context.institution_id:
        return False
    if ("institution", institution_id) in context.scope_nodes:
        return True
    if campus_id is not None and ("campus", campus_id) in context.scope_nodes:
        return True
    if dept_id is not None and ("department", dept_id) in context.scope_nodes:
        return True
    return ("self", user_id) in context.scope_nodes


def get_permission_catalog(db: Session, context: AuthContext) -> list[SysPermission]:
    rows = list(db.scalars(select(SysPermission).where(SysPermission.yn == 1).order_by(SysPermission.id)).all())
    if context.is_platform_admin:
        return rows
    if "platform_operator" in context.platform_role_codes:
        return [row for row in rows if row.assignable == 1]
    return [row for row in rows if row.assignable == 1 and row.permission_code in context.permissions]


def get_platform_role(db: Session, role_code: str) -> SysPlatformRole:
    role = db.scalar(
        select(SysPlatformRole).where(
            SysPlatformRole.role_code == role_code,
            SysPlatformRole.yn == 1,
        )
    )
    if role is None:
        raise not_found("ROLE_NOT_FOUND", f"平台角色不存在：{role_code}")
    return role


def get_institution_role(db: Session, institution_id: int, role_code: str) -> OrgStaffRole:
    role = db.scalar(
        select(OrgStaffRole).where(
            OrgStaffRole.institution_id == institution_id,
            OrgStaffRole.role_code == role_code,
            OrgStaffRole.yn == 1,
        )
    )
    if role is None:
        raise not_found("ROLE_NOT_FOUND", f"机构角色不存在：{role_code}")
    return role


def role_permission_codes(db: Session, role_type: str, role_id: int) -> set[str]:
    if role_type == "platform":
        return _permission_map_for_platform_roles(db, [role_id]).get(role_id, set())
    return _permission_map_for_institution_roles(db, [role_id]).get(role_id, set())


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


def validate_role_assignable(
    db: Session,
    context: AuthContext,
    *,
    institution_id: int,
    role: OrgStaffRole,
    target_scope_type: str,
    target_scope_id: int,
) -> None:
    if role.institution_id != institution_id:
        raise unprocessable("ROLE_SCOPE_EXCEEDED", "角色不属于目标机构")
    if role.role_code == "institution_admin" and not context.is_platform_admin:
        raise forbidden("ROLE_SCOPE_EXCEEDED", "只有平台管理员可以分配机构管理员角色")

    codes = role_permission_codes(db, "institution", role.id)
    permission_rows = db.scalars(
        select(SysPermission).where(SysPermission.permission_code.in_(codes), SysPermission.yn == 1)
    ).all() if codes else []
    if any(row.assignable != 1 for row in permission_rows):
        raise unprocessable("RESERVED_PERMISSION_NOT_ASSIGNABLE", "角色包含预留权限点，不能分配")
    if not context.is_platform_admin and not codes.issubset(context.permissions):
        raise forbidden("ROLE_SCOPE_EXCEEDED", "不能分配超出自身权限的角色")

    if context.is_platform_admin:
        return
    if context.institution_id != institution_id:
        raise forbidden("DATA_SCOPE_DENIED", "目标机构不在当前范围")
    if target_scope_type == "institution":
        if ("institution", institution_id) not in context.scope_nodes:
            raise forbidden("ROLE_SCOPE_EXCEEDED", "不能分配机构级数据范围")
    elif target_scope_type == "campus":
        if ("campus", target_scope_id) not in context.scope_nodes and ("institution", institution_id) not in context.scope_nodes:
            raise forbidden("ROLE_SCOPE_EXCEEDED", "不能分配超出本校区的数据范围")
    elif target_scope_type == "department":
        if ("department", target_scope_id) in context.scope_nodes or ("institution", institution_id) in context.scope_nodes:
            return
        dept = db.get(OrgDepartment, target_scope_id)
        if dept and dept.campus_id and ("campus", dept.campus_id) in context.scope_nodes:
            return
        raise forbidden("ROLE_SCOPE_EXCEEDED", "不能分配超出本部门的数据范围")
    # self is allowed


def count_active_platform_admins(db: Session, *, exclude_user_id: int | None = None) -> int:
    role = db.scalar(select(SysPlatformRole).where(SysPlatformRole.role_code == "platform_admin"))
    if role is None:
        return 0
    query = (
        select(func.count(func.distinct(SysUserRole.user_id)))
        .join(SysUser, SysUser.id == SysUserRole.user_id)
        .where(
            SysUserRole.role_type == "platform",
            SysUserRole.role_id == role.id,
            SysUserRole.yn == 1,
            SysUser.yn == 1,
        )
    )
    if exclude_user_id is not None:
        query = query.where(SysUserRole.user_id != exclude_user_id)
    return int(db.scalar(query) or 0)


def count_active_institution_admins(db: Session, institution_id: int, *, exclude_user_id: int | None = None) -> int:
    role = db.scalar(
        select(OrgStaffRole).where(
            OrgStaffRole.institution_id == institution_id,
            OrgStaffRole.role_code == "institution_admin",
        )
    )
    if role is None:
        return 0
    query = (
        select(func.count(func.distinct(SysUserRole.user_id)))
        .join(SysUser, SysUser.id == SysUserRole.user_id)
        .join(StaffProfile, and_(
            StaffProfile.user_id == SysUserRole.user_id,
            StaffProfile.institution_id == SysUserRole.institution_id,
            StaffProfile.yn == 1,
        ))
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


def ensure_platform_admin_remains(db: Session, *, exclude_user_id: int | None = None) -> None:
    if count_active_platform_admins(db, exclude_user_id=exclude_user_id) < 1:
        raise forbidden("LAST_ADMIN_PROTECTED", "至少保留一个启用的平台管理员")


def ensure_institution_admin_remains(db: Session, institution_id: int, *, exclude_user_id: int | None = None) -> None:
    if count_active_institution_admins(db, institution_id, exclude_user_id=exclude_user_id) < 1:
        raise forbidden("LAST_ADMIN_PROTECTED", "每个机构至少保留一个启用的机构管理员")


def ensure_org_assignment(db: Session, institution_id: int, campus_id: int | None, dept_id: int | None) -> tuple[OrgCampus | None, OrgDepartment | None]:
    institution = db.get(OrgInstitution, institution_id)
    if institution is None or institution.yn != 1:
        raise not_found("INSTITUTION_NOT_FOUND", "机构不存在或已停用")
    campus = None
    if campus_id is not None:
        campus = db.get(OrgCampus, campus_id)
        if campus is None or campus.yn != 1 or campus.institution_id != institution_id:
            raise unprocessable("ORG_SCOPE_MISMATCH", "校区不存在、已停用或不属于目标机构")
    dept = None
    if dept_id is not None:
        dept = db.get(OrgDepartment, dept_id)
        if dept is None or dept.yn != 1 or dept.institution_id != institution_id:
            raise unprocessable("ORG_SCOPE_MISMATCH", "部门不存在、已停用或不属于目标机构")
        if dept.campus_id is None and campus_id is not None:
            raise unprocessable("ORG_SCOPE_MISMATCH", "机构级部门要求员工不选择校区")
        if dept.campus_id is not None and dept.campus_id != campus_id:
            raise unprocessable("ORG_SCOPE_MISMATCH", "部门校区与员工校区不一致")
    return campus, dept
