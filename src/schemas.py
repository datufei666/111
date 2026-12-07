from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

ScopeType = Literal["institution", "campus", "department", "self"]
PlatformUserType = Literal["platform_operator", "institution_admin"]


class ContactMixin(BaseModel):
    mobile: str | None = Field(default=None, max_length=32)
    email: str | None = Field(default=None, max_length=128)

    @model_validator(mode="after")
    def require_contact(self) -> "ContactMixin":
        if not self.mobile and not self.email:
            raise ValueError("手机号与邮箱至少填写一个")
        return self


class RoleAssignmentItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    roleCode: str = Field(min_length=1)
    dataScopeType: ScopeType
    scopeNodeId: int = Field(ge=0)
    primary: bool = False

    @model_validator(mode="after")
    def validate_scope_node(self) -> "RoleAssignmentItem":
        if self.dataScopeType in {"institution", "campus", "department"} and self.scopeNodeId <= 0:
            raise ValueError("机构/校区/部门范围必须提供 scopeNodeId")
        if self.dataScopeType == "self" and self.scopeNodeId != 0:
            raise ValueError("self 范围的 scopeNodeId 必须为 0")
        return self


class RoleListMixin(BaseModel):
    roles: list[RoleAssignmentItem] = Field(min_length=1)

    @model_validator(mode="after")
    def require_one_primary(self) -> "RoleListMixin":
        if sum(1 for role in self.roles if role.primary) != 1:
            raise ValueError("必须恰好指定一个主岗位角色")
        return self


class PlatformUserCreate(ContactMixin):
    model_config = ConfigDict(extra="forbid")

    userType: PlatformUserType
    nickname: str = Field(min_length=1, max_length=64)
    realName: str | None = Field(default=None, max_length=64)
    gender: str | None = Field(default=None, max_length=16)
    birthday: str | None = Field(default=None, max_length=32)
    platformRoleCodes: list[str] = Field(default_factory=list)
    institutionId: int | None = None
    roleCode: str | None = None
    remark: str | None = None

    @model_validator(mode="after")
    def validate_type_fields(self) -> "PlatformUserCreate":
        if self.userType == "platform_operator" and not self.platformRoleCodes:
            raise ValueError("平台运营必须指定 platformRoleCodes")
        if self.userType == "institution_admin" and (not self.institutionId or not self.roleCode):
            raise ValueError("机构管理员必须指定 institutionId 与 roleCode")
        return self


class PlatformUserUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    nickname: str | None = Field(default=None, min_length=1, max_length=64)
    realName: str | None = Field(default=None, max_length=64)
    mobile: str | None = Field(default=None, max_length=32)
    email: str | None = Field(default=None, max_length=128)
    gender: str | None = Field(default=None, max_length=16)
    birthday: str | None = Field(default=None, max_length=32)
    remark: str | None = None


class PlatformRoleAssignment(BaseModel):
    model_config = ConfigDict(extra="forbid")

    platformRoleCodes: list[str] = Field(min_length=1)


class InstitutionUserCreate(ContactMixin, RoleListMixin):
    model_config = ConfigDict(extra="forbid")

    nickname: str = Field(min_length=1, max_length=64)
    realName: str | None = Field(default=None, max_length=64)
    gender: str | None = Field(default=None, max_length=16)
    birthday: str | None = Field(default=None, max_length=32)
    campusId: int | None = None
    deptId: int | None = None
    staffNo: str | None = Field(default=None, max_length=64)
    teacherIntro: str | None = None
    remark: str | None = None


class InstitutionUserUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    nickname: str | None = Field(default=None, min_length=1, max_length=64)
    realName: str | None = Field(default=None, max_length=64)
    mobile: str | None = Field(default=None, max_length=32)
    email: str | None = Field(default=None, max_length=128)
    gender: str | None = Field(default=None, max_length=16)
    birthday: str | None = Field(default=None, max_length=32)
    campusId: int | None = None
    deptId: int | None = None
    staffNo: str | None = Field(default=None, max_length=64)
    teacherIntro: str | None = None
    remark: str | None = None


class InstitutionRoleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    roleCode: str = Field(min_length=1, max_length=64)
    roleName: str = Field(min_length=1, max_length=64)
    roleCategory: str | None = Field(default=None, max_length=32)
    dataScopeType: ScopeType
    permissionCodes: list[str] = Field(min_length=1)
    description: str | None = None
    sortNo: int = 0


class InstitutionRoleUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    roleName: str | None = Field(default=None, min_length=1, max_length=64)
    roleCategory: str | None = Field(default=None, max_length=32)
    dataScopeType: ScopeType | None = None
    permissionCodes: list[str] | None = None
    description: str | None = None
    sortNo: int | None = None


class RolePermissionUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    permissionCodes: list[str] = Field(min_length=1)


class InstitutionRoleAssignment(BaseModel):
    model_config = ConfigDict(extra="forbid")

    roles: list[RoleAssignmentItem] = Field(min_length=1)

    @model_validator(mode="after")
    def require_one_primary(self) -> "InstitutionRoleAssignment":
        if sum(1 for role in self.roles if role.primary) != 1:
            raise ValueError("必须恰好指定一个主岗位角色")
        return self
