from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

RbacScopeType = Literal["institution", "campus", "department", "self"]


class RbacRoleItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    roleCode: str = Field(min_length=1)
    dataScopeType: RbacScopeType
    scopeNodeId: int = Field(ge=0)
    primary: bool = False

    @model_validator(mode="after")
    def validate_scope(self) -> "RbacRoleItem":
        if self.dataScopeType in {"institution", "campus", "department"} and self.scopeNodeId <= 0:
            raise ValueError("机构/校区/部门范围必须提供 scopeNodeId")
        if self.dataScopeType == "self" and self.scopeNodeId != 0:
            raise ValueError("self 范围的 scopeNodeId 必须为 0")
        return self


class RbacAssignmentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    roles: list[RbacRoleItem] = Field(min_length=1)

    @model_validator(mode="after")
    def require_primary(self) -> "RbacAssignmentRequest":
        if sum(1 for role in self.roles if role.primary) != 1:
            raise ValueError("必须恰好指定一个主岗位角色")
        return self


class RbacCheckRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    targetUserId: int = Field(gt=0)
    permissionCode: str = Field(min_length=1)
    institutionId: int | None = None
    campusId: int | None = None
    deptId: int | None = None
