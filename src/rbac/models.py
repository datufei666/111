"""RBAC module model re-exports.

The module owns its RBAC domain code while reusing the shared SQLAlchemy
models and database connection layer from the base backend.
"""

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

__all__ = [
    "OrgCampus",
    "OrgDepartment",
    "OrgInstitution",
    "OrgRolePermission",
    "OrgStaffRole",
    "StaffProfile",
    "StudentProfile",
    "SysPermission",
    "SysPlatformRole",
    "SysPlatformRolePermission",
    "SysUser",
    "SysUserRole",
]
