from __future__ import annotations

from sqlalchemy import and_, delete, func, select
from sqlalchemy.orm import Session

from ..errors import conflict, forbidden, not_found, unprocessable
from ..models import OrgRolePermission, OrgStaffRole, StaffProfile, SysPermission, SysPlatformRole, SysUserRole
from ..schemas import InstitutionRoleCreate, InstitutionRoleUpdate, RolePermissionUpdate
from ..utils import local_now
from .audit import write_audit
from .authz import AuthContext, get_institution_role
from .serializers import role_payload


def _assert_institution_in_context(context: AuthContext, institution_id: int) -> None:
    if context.platform_scope:
        return
    if context.institution_id != institution_id:
        raise forbidden("DATA_SCOPE_DENIED", "目标机构不在当前数据范围")


def _permission_rows(db: Session, codes: list[str]) -> list[SysPermission]:
    if not codes:
        return []
    rows = list(
        db.scalars(
            select(SysPermission).where(
                SysPermission.permission_code.in_(codes),
                SysPermission.yn == 1,
            )
        ).all()
    )
    if len(rows) != len(set(codes)):
        missing = sorted(set(codes) - {row.permission_code for row in rows})
        raise not_found("PERMISSION_NOT_FOUND", f"权限点不存在：{', '.join(missing)}")
    return rows


def _validate_permission_codes(db: Session, context: AuthContext, codes: list[str]) -> list[SysPermission]:
    rows = _permission_rows(db, codes)
    if any(row.assignable != 1 for row in rows):
        raise unprocessable("RESERVED_PERMISSION_NOT_ASSIGNABLE", "预留权限点不能分配给角色")
    if not context.is_platform_admin:
        allowed = {row.permission_code for row in rows if row.permission_code in context.permissions}
        if allowed != set(codes):
            raise forbidden("ROLE_SCOPE_EXCEEDED", "不能创建超出自身权限的角色")
    return rows


def list_institution_roles(db: Session, context: AuthContext, institution_id: int) -> list[dict]:
    _assert_institution_in_context(context, institution_id)
    roles = list(
        db.scalars(
            select(OrgStaffRole).where(OrgStaffRole.institution_id == institution_id).order_by(OrgStaffRole.sort_no, OrgStaffRole.id)
        ).all()
    )
    return [role_payload(db, role, role_type="institution") for role in roles]


def list_platform_roles(db: Session) -> list[dict]:
    roles = list(db.scalars(select(SysPlatformRole).where(SysPlatformRole.yn == 1).order_by(SysPlatformRole.id)).all())
    return [role_payload(db, role, role_type="platform") for role in roles]


def _ensure_role_code_unique(db: Session, institution_id: int, role_code: str, exclude_id: int | None = None) -> None:
    query = select(OrgStaffRole.id).where(
        OrgStaffRole.institution_id == institution_id,
        OrgStaffRole.role_code == role_code,
    )
    if exclude_id is not None:
        query = query.where(OrgStaffRole.id != exclude_id)
    if db.scalar(query) is not None:
        raise conflict("DUPLICATE_ROLE_CODE", "机构内角色编码已存在")


def create_institution_role(
    db: Session,
    context: AuthContext,
    institution_id: int,
    payload: InstitutionRoleCreate,
) -> dict:
    _assert_institution_in_context(context, institution_id)
    _ensure_role_code_unique(db, institution_id, payload.roleCode)
    permissions = _validate_permission_codes(db, context, payload.permissionCodes)
    now = local_now()
    role = OrgStaffRole(
        institution_id=institution_id,
        role_code=payload.roleCode,
        role_name=payload.roleName,
        role_category=payload.roleCategory,
        data_scope_type=payload.dataScopeType,
        built_in=0,
        description=payload.description,
        sort_no=payload.sortNo,
        yn=1,
        created_at=now,
        updated_at=now,
    )
    db.add(role)
    db.flush()
    for permission in permissions:
        db.add(OrgRolePermission(
            role_id=role.id,
            permission_id=permission.id,
            yn=1,
            created_at=now,
            updated_at=now,
        ))
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="ROLE_CREATED",
        resource_type="role",
        resource_id=role.id,
        institution_id=institution_id,
        detail={"角色": role.role_name, "编码": role.role_code, "权限点": payload.permissionCodes},
    )
    db.commit()
    return role_payload(db, role, role_type="institution")


def update_institution_role(
    db: Session,
    context: AuthContext,
    institution_id: int,
    role_id: int,
    payload: InstitutionRoleUpdate,
) -> dict:
    _assert_institution_in_context(context, institution_id)
    role = db.get(OrgStaffRole, role_id)
    if role is None or role.institution_id != institution_id:
        raise not_found("ROLE_NOT_FOUND", "角色不存在")
    if role.built_in == 1:
        allowed_fields = {"roleName", "sortNo"}
        if set(payload.model_fields_set) - allowed_fields:
            raise conflict("ROLE_BUILT_IN", "内置角色只允许修改名称和排序")
    if "roleName" in payload.model_fields_set and payload.roleName is not None:
        role.role_name = payload.roleName
    if "roleCategory" in payload.model_fields_set:
        role.role_category = payload.roleCategory
    if "description" in payload.model_fields_set:
        role.description = payload.description
    if "sortNo" in payload.model_fields_set and payload.sortNo is not None:
        role.sort_no = payload.sortNo
    if "dataScopeType" in payload.model_fields_set and payload.dataScopeType is not None:
        if role.built_in == 1:
            raise conflict("ROLE_BUILT_IN", "内置角色不能修改数据范围")
        role.data_scope_type = payload.dataScopeType
    if payload.permissionCodes is not None:
        if role.built_in == 1:
            raise conflict("ROLE_BUILT_IN", "内置角色不能修改权限点")
        permissions = _validate_permission_codes(db, context, payload.permissionCodes)
        db.execute(delete(OrgRolePermission).where(OrgRolePermission.role_id == role.id))
        for permission in permissions:
            db.add(OrgRolePermission(
                role_id=role.id,
                permission_id=permission.id,
                yn=1,
                created_at=local_now(),
                updated_at=local_now(),
            ))
    role.updated_at = local_now()
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="ROLE_UPDATED",
        resource_type="role",
        resource_id=role.id,
        institution_id=institution_id,
        detail={"角色": role.role_name, "变更": list(payload.model_fields_set)},
    )
    db.commit()
    return role_payload(db, role, role_type="institution")


def set_role_permissions(
    db: Session,
    context: AuthContext,
    institution_id: int,
    role_id: int,
    payload: RolePermissionUpdate,
) -> dict:
    _assert_institution_in_context(context, institution_id)
    role = db.get(OrgStaffRole, role_id)
    if role is None or role.institution_id != institution_id:
        raise not_found("ROLE_NOT_FOUND", "角色不存在")
    if role.built_in == 1:
        raise conflict("ROLE_BUILT_IN", "内置角色不能修改权限点")
    permissions = _validate_permission_codes(db, context, payload.permissionCodes)
    db.execute(delete(OrgRolePermission).where(OrgRolePermission.role_id == role.id))
    now = local_now()
    for permission in permissions:
        db.add(OrgRolePermission(
            role_id=role.id,
            permission_id=permission.id,
            yn=1,
            created_at=now,
            updated_at=now,
        ))
    role.updated_at = now
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="ROLE_PERMISSIONS_UPDATED",
        resource_type="role",
        resource_id=role.id,
        institution_id=institution_id,
        detail={"角色": role.role_name, "权限点": payload.permissionCodes},
    )
    db.commit()
    return role_payload(db, role, role_type="institution")


def delete_institution_role(db: Session, context: AuthContext, institution_id: int, role_id: int) -> None:
    _assert_institution_in_context(context, institution_id)
    role = db.get(OrgStaffRole, role_id)
    if role is None or role.institution_id != institution_id:
        raise not_found("ROLE_NOT_FOUND", "角色不存在")
    if role.built_in == 1:
        raise conflict("ROLE_BUILT_IN", "内置角色不能删除")
    in_use = db.scalar(
        select(func.count()).select_from(SysUserRole).where(
            SysUserRole.role_type == "institution",
            SysUserRole.role_id == role.id,
            SysUserRole.yn == 1,
        )
    )
    if in_use:
        raise conflict("ROLE_IN_USE", "角色仍被用户绑定")
    primary_in_use = db.scalar(
        select(func.count()).select_from(StaffProfile).where(
            StaffProfile.staff_role_id == role.id,
        )
    )
    if primary_in_use:
        raise conflict("ROLE_IN_USE", "角色仍被职员档案作为主岗位引用")
    role.yn = 0
    role.updated_at = local_now()
    write_audit(
        db,
        operator_user_id=context.user_id,
        action="ROLE_DELETED",
        resource_type="role",
        resource_id=role.id,
        institution_id=institution_id,
        detail={"角色": role.role_name, "编码": role.role_code},
    )
    db.commit()
