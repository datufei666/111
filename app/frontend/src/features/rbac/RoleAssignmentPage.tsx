"use client";

import { useEffect, useMemo, useState } from "react";
import { Avatar, Badge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { getCampusName, getDepartmentName, getInstitutionName, SCOPE_LABELS } from "@/lib/mock-data";
import { permissionCodesForPersona } from "@/lib/permissions";
import { useMockStore } from "@/lib/store";
import type { Role, RoleRef, ScopeType, User } from "@/lib/types";

const SCOPE_ORDER: Record<ScopeType, number> = { self: 0, department: 1, campus: 2, institution: 3, platform: 4 };
const MANAGEMENT_ROLE_CODES = new Set(["institution_admin", "campus_admin", "department_manager"]);

function scopeOptionsForRole(role: Role): ScopeType[] {
  const max = SCOPE_ORDER[role.scopeType];
  if (max === 3) return ["institution", "campus", "department", "self"];
  if (max === 2) return ["campus", "department", "self"];
  if (max === 1) return ["department", "self"];
  return ["self"];
}

function scopeLabelForUser(user: User, scope: ScopeType): string {
  if (scope === "institution") return getInstitutionName(user.institutionId);
  if (scope === "campus") return user.campusId ? getCampusName(user.campusId) : "本机构";
  if (scope === "department") return user.deptId ? getDepartmentName(user.deptId) : "本部门";
  return "仅本人";
}

export function RoleAssignmentPage() {
  const { persona, visibleUsers, visibleRoles, updateUser, pushToast } = useMockStore();
  const assignableUsers = useMemo(
    () => visibleUsers.filter((user) => user.userType === "staff" && Boolean(user.institutionId)),
    [visibleUsers]
  );
  const defaultUser = assignableUsers.find((user) => user.id === "u-006") ?? assignableUsers[0];
  const [selectedUserId, setSelectedUserId] = useState(defaultUser?.id ?? "");
  const [selectedRoleCodes, setSelectedRoleCodes] = useState<string[]>([]);
  const [primaryRoleCode, setPrimaryRoleCode] = useState("");
  const [scopeOverrides, setScopeOverrides] = useState<Record<string, ScopeType>>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!assignableUsers.some((user) => user.id === selectedUserId)) {
      setSelectedUserId(defaultUser?.id ?? "");
    }
  }, [assignableUsers, defaultUser?.id, selectedUserId]);

  const selectedUser = assignableUsers.find((user) => user.id === selectedUserId);
  const roleOptions = useMemo(
    () => visibleRoles.filter((role) => role.institutionId === selectedUser?.institutionId && role.status === "active"),
    [selectedUser?.institutionId, visibleRoles]
  );
  const actorPermissions = permissionCodesForPersona(persona);

  useEffect(() => {
    const user = assignableUsers.find((item) => item.id === selectedUserId);
    if (!user) {
      setSelectedRoleCodes([]);
      setPrimaryRoleCode("");
      setScopeOverrides({});
      return;
    }
    setSelectedRoleCodes(user.roles.map((role) => role.roleCode));
    setPrimaryRoleCode(user.roles.find((role) => role.primary)?.roleCode ?? user.roles[0]?.roleCode ?? "");
    setScopeOverrides(Object.fromEntries(user.roles.map((role) => [role.roleCode, role.scopeType])));
    setSuccess("");
    setError("");
  }, [selectedUserId]); // reset only when the selected user changes, not on store updates

  function assignmentBlockReason(role: Role): string | null {
    if (persona.id === "platform_admin") return null;
    if (role.code === "institution_admin") return "仅平台管理员可分配机构管理员";
    if (MANAGEMENT_ROLE_CODES.has(role.code) && persona.id !== "institution_admin") return "校区/部门负责人不能分配管理角色";
    if (!role.permissionCodes.every((code) => actorPermissions.includes(code))) return "角色权限超出当前身份权限";
    if (persona.id === "campus_admin" && !["campus", "self"].includes(role.scopeType)) return "超出本校区数据范围";
    if (persona.id === "department_manager" && !["department", "self"].includes(role.scopeType)) return "超出本部门数据范围";
    return null;
  }

  function toggleRole(role: Role) {
    if (assignmentBlockReason(role)) return;
    setSelectedRoleCodes((prev) => {
      if (prev.includes(role.code)) {
        const next = prev.filter((code) => code !== role.code);
        if (primaryRoleCode === role.code) setPrimaryRoleCode(next[0] ?? "");
        return next;
      }
      setScopeOverrides((scopes) => ({ ...scopes, [role.code]: role.scopeType }));
      return [...prev, role.code];
    });
  }

  function save() {
    if (!selectedUser) return;
    if (!selectedRoleCodes.length) {
      setError("至少选择一个角色。");
      return;
    }
    if (!primaryRoleCode || !selectedRoleCodes.includes(primaryRoleCode)) {
      setError("请指定一个已选中的主岗位角色。");
      return;
    }
    const roles: RoleRef[] = selectedRoleCodes.map((code) => {
      const role = roleOptions.find((item) => item.code === code);
      const scope = scopeOverrides[code] ?? role?.scopeType ?? "self";
      return {
        roleCode: code,
        scopeType: scope,
        scopeLabel: scopeLabelForUser(selectedUser, scope),
        primary: code === primaryRoleCode
      };
    });
    updateUser({ ...selectedUser, roles });
    setError("");
    setSuccess("角色分配已保存，权限缓存已失效。");
    pushToast("角色分配已保存。");
  }

  const selectedRoles = roleOptions.filter((role) => selectedRoleCodes.includes(role.code));
  const blockedRoles = roleOptions.filter((role) => assignmentBlockReason(role));

  return (
    <div data-testid="role-assignment-page">
      <PageHeader
        title="RBAC 角色分配"
        subtitle="在机构上下文中为用户选择角色、主岗位与数据范围；分配前执行权限子集与范围校验。"
        actions={<Badge tone="warning">防提权校验开启</Badge>}
      />

      <div className="card">
        <div className="toolbar">
          <label className="field-label" htmlFor="role-assignment-user" style={{ margin: 0 }}>目标用户</label>
          <select
            id="role-assignment-user"
            className="select"
            aria-label="目标用户"
            value={selectedUserId}
            onChange={(event) => setSelectedUserId(event.target.value)}
            data-testid="role-assignment-user-select"
            style={{ width: 280 }}
          >
            {assignableUsers.map((user) => (
              <option key={user.id} value={user.id}>{user.nickname} · {user.staffNo ?? user.id}</option>
            ))}
          </select>
          <span className="spacer" />
          <span className="chip">机构：{selectedUser ? getInstitutionName(selectedUser.institutionId) : "—"}</span>
        </div>
        {selectedUser ? (
          <div className="card-body">
            <div className="user-cell">
              <Avatar name={selectedUser.nickname} color={selectedUser.avatarColor} size="lg" />
              <div className="user-meta">
                <div className="user-name" style={{ fontSize: 17 }}>{selectedUser.nickname}</div>
                <div className="user-sub">{selectedUser.staffNo} · {getInstitutionName(selectedUser.institutionId)}</div>
              </div>
            </div>
          </div>
        ) : <EmptyState title="没有可分配用户" description="当前身份范围内没有机构员工。" />}
      </div>

      <div className="grid grid-main" style={{ marginTop: 16 }}>
        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <div><h2 className="card-title">可选角色</h2><p className="card-sub">勾选角色；灰色项被防提权规则拦截</p></div>
              <span className="chip"><strong>{selectedRoles.length}</strong> 已选</span>
            </div>
            <div className="card-body">
              <div className="grid grid-2">
                {roleOptions.map((role) => {
                  const reason = assignmentBlockReason(role);
                  const checked = selectedRoleCodes.includes(role.code);
                  return (
                    <label
                      key={role.id}
                      className={`role-option-card ${checked ? "selected" : ""} ${reason ? "blocked" : ""}`}
                      data-testid={`role-option-${role.code}`}
                    >
                      <input
                        type="checkbox"
                        aria-label={`选择角色 ${role.name}`}
                        checked={checked}
                        disabled={Boolean(reason)}
                        onChange={() => toggleRole(role)}
                        style={{ accentColor: "var(--accent)", marginTop: 3 }}
                      />
                      <span style={{ flex: 1 }}>
                        <span className="role-name">{role.name}</span>
                        <span className="role-code">{role.code}</span>
                        <span className="role-desc" style={{ display: "block", minHeight: 0, margin: "6px 0" }}>{role.description}</span>
                        <span className="chip-row">
                          <Badge tone={role.builtIn ? "violet" : "warning"}>{role.builtIn ? "内置" : "自定义"}</Badge>
                          <Badge tone="neutral">{SCOPE_LABELS[role.scopeType]}</Badge>
                          <span className="chip"><strong>{role.permissionCodes.length}</strong> 权限点</span>
                        </span>
                        {reason ? <span className="field-hint" style={{ display: "block", marginTop: 6, color: "var(--amber)" }}>{reason}</span> : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div><h2 className="card-title">主岗位与数据范围</h2><p className="card-sub">必须恰好一个主岗位；范围不能超过角色上限</p></div></div>
            <div className="card-body">
              {selectedRoles.length ? selectedRoles.map((role) => {
                const options = scopeOptionsForRole(role);
                const scope = scopeOverrides[role.code] ?? role.scopeType;
                return (
                  <div key={role.id} style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,0.8fr) 100px", gap: 10, alignItems: "center", marginBottom: 10 }}>
                    <span className="chip"><strong>{role.name}</strong><span className="mono">{role.code}</span></span>
                    <select
                      className="select"
                      aria-label={`数据范围 ${role.name}`}
                      value={scope}
                      onChange={(event) => setScopeOverrides((prev) => ({ ...prev, [role.code]: event.target.value as ScopeType }))}
                    >
                      {options.map((option) => <option key={option} value={option}>{SCOPE_LABELS[option]}</option>)}
                    </select>
                    <label className="chip" style={{ justifyContent: "center", cursor: "pointer" }}>
                      <input
                        type="radio"
                        name="rbac-primary-role"
                        aria-label={`设为主岗位 ${role.name}`}
                        checked={primaryRoleCode === role.code}
                        onChange={() => setPrimaryRoleCode(role.code)}
                        data-testid={`role-assignment-primary-${role.code}`}
                        style={{ accentColor: "var(--accent)" }}
                      />
                      主岗位
                    </label>
                  </div>
                );
              }) : <EmptyState title="尚未选择角色" description="从左上方角色列表勾选角色。" />}
              {error ? <div className="field-hint" role="alert" style={{ color: "var(--red)", marginTop: 8 }} data-testid="role-assignment-error">{error}</div> : null}
              {success ? <div className="field-hint" style={{ color: "var(--green)", marginTop: 8 }} data-testid="role-assignment-success">{success}</div> : null}
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                <button type="button" className="btn btn-primary" onClick={save} data-testid="role-assignment-save" disabled={!selectedUser}>
                  <Icon name="check" size={15} /> 保存角色分配
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><div><h2 className="card-title">分配预览</h2><p className="card-sub">保存后立即生效</p></div></div>
            <div className="card-body tight">
              <div className="summary-line"><span className="k">目标用户</span><span className="v">{selectedUser?.nickname ?? "—"}</span></div>
              <div className="summary-line"><span className="k">主岗位</span><span className="v">{selectedRoles.find((role) => role.code === primaryRoleCode)?.name ?? "未指定"}</span></div>
              <div className="summary-line"><span className="k">角色数</span><span className="v">{selectedRoles.length}</span></div>
              <div className="summary-line"><span className="k">权限点</span><span className="v">{new Set(selectedRoles.flatMap((role) => role.permissionCodes)).size}</span></div>
              <div className="divider" />
              <div className="chip-row">
                {selectedRoles.map((role) => (
                  <span className="chip" key={role.id}><strong>{role.name}</strong><span className="mono">{SCOPE_LABELS[scopeOverrides[role.code] ?? role.scopeType]}</span></span>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div><h2 className="card-title">防提权检查</h2><p className="card-sub">当前身份不能分配更高权限</p></div></div>
            <div className="card-body tight">
              <div className="summary-line"><span className="k">当前身份</span><span className="v">{persona.title}</span></div>
              <div className="summary-line"><span className="k">可分配角色</span><span className="v">{roleOptions.length - blockedRoles.length} / {roleOptions.length}</span></div>
              <div className="summary-line"><span className="k">被拦截角色</span><span className="v">{blockedRoles.length}</span></div>
              <div className="divider" />
              <div className="chip-row">
                {blockedRoles.slice(0, 4).map((role) => (
                  <span className="chip" key={role.id} title={assignmentBlockReason(role) ?? ""}><strong>{role.name}</strong> 已拦截</span>
                ))}
                {!blockedRoles.length ? <span className="chip">未发现越权角色</span> : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
