"use client";

import { useEffect, useMemo, useState } from "react";
import { Avatar, Badge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { PERMISSIONS, SCOPE_LABELS } from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";
import type { Role } from "@/lib/types";

const OPERATIONS = [
  { label: "GET /api/v1/institutions/{institution_id}/users", permission: "user:account:read" },
  { label: "POST /api/v1/institutions/{institution_id}/users", permission: "user:account:create" },
  { label: "PUT /api/v1/institutions/{institution_id}/users/{user_id}/roles", permission: "user:role:assign" },
  { label: "GET /api/v1/audit-logs", permission: "audit:log:read" },
  { label: "GET /api/v1/platform/users", permission: "platform:user:read" },
  { label: "POST /api/v1/platform/users", permission: "platform:user:create" },
  { label: "PUT /api/v1/platform/users/{user_id}/platform-roles", permission: "platform:role:assign" },
  { label: "GET /api/v1/permissions", permission: "permission:catalog:read" }
];

export function PermissionSimulatorPage() {
  const { persona, visibleUsers, roles } = useMockStore();
  const defaultUser = visibleUsers.find((user) => user.nickname === persona.name)
    ?? visibleUsers.find((user) => user.userType === "staff")
    ?? visibleUsers[0];
  const [selectedUserId, setSelectedUserId] = useState(defaultUser?.id ?? "");
  const [permissionCode, setPermissionCode] = useState("user:account:create");
  const [operationLabel, setOperationLabel] = useState(OPERATIONS[0].label);

  useEffect(() => {
    if (!visibleUsers.some((user) => user.id === selectedUserId)) {
      setSelectedUserId(defaultUser?.id ?? "");
    }
  }, [defaultUser?.id, selectedUserId, visibleUsers]);

  const selectedUser = visibleUsers.find((user) => user.id === selectedUserId);
  const userRoles = useMemo(() => {
    if (!selectedUser) return [] as Role[];
    return selectedUser.roles
      .map((ref) => roles.find((role) => role.code === ref.roleCode && role.institutionId === selectedUser.institutionId))
      .filter((role): role is Role => Boolean(role));
  }, [roles, selectedUser]);

  const effectivePermissions = useMemo(
    () => new Set(userRoles.flatMap((role) => role.permissionCodes)),
    [userRoles]
  );
  const scopeTypes = Array.from(new Set(userRoles.map((role) => role.scopeType)));
  const grantingRoles = userRoles.filter((role) => role.permissionCodes.includes(permissionCode));
  const allowed = effectivePermissions.has(permissionCode);
  const operation = OPERATIONS.find((item) => item.label === operationLabel) ?? OPERATIONS[0];
  const operationAllowed = effectivePermissions.has(operation.permission);
  const selectedPermission = PERMISSIONS.find((permission) => permission.code === permissionCode);

  return (
    <div data-testid="permission-simulator-page">
      <PageHeader
        title="有效权限模拟器"
        subtitle="选择用户，按当前角色与数据范围模拟后端判定；用于联调前的权限自查。"
        actions={<Badge tone="info">Mock 判定 · 不调用后端</Badge>}
      />

      <div className="grid grid-4">
        <StatCard label="模拟用户" value={selectedUserId ? 1 : 0} icon="user" foot={selectedUser?.nickname ?? "未选择"} />
        <StatCard label="角色" value={userRoles.length} icon="shield" tone="violet" foot="平台 + 机构角色并集" />
        <StatCard label="有效权限" value={effectivePermissions.size} icon="key" tone="blue" foot="去重后的权限点" />
        <StatCard label="判定结果" value={allowed ? 1 : 0} icon={allowed ? "check" : "lock"} tone={allowed ? "teal" : "red"} foot={allowed ? "允许" : "拒绝"} />
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <label className="field-label" htmlFor="simulator-user" style={{ margin: 0 }}>模拟用户</label>
          <select
            id="simulator-user"
            className="select"
            aria-label="模拟用户"
            value={selectedUserId}
            onChange={(event) => setSelectedUserId(event.target.value)}
            style={{ width: 260 }}
          >
            {visibleUsers.map((user) => (
              <option key={user.id} value={user.id}>{user.nickname} · {user.userType === "learner" ? "学员" : user.roles[0]?.roleCode ?? "无角色"}</option>
            ))}
          </select>
          <span className="spacer" />
          <span className="chip">结果取角色权限并集</span>
        </div>
        {selectedUser ? (
          <div className="card-body">
            <div className="user-cell" style={{ marginBottom: 14 }}>
              <Avatar name={selectedUser.nickname} color={selectedUser.avatarColor} size="lg" />
              <div className="user-meta">
                <div className="user-name" style={{ fontSize: 17 }}>{selectedUser.nickname}</div>
                <div className="user-sub">
                  {selectedUser.userType === "learner" ? "学员" : selectedUser.institutionId ? "机构员工" : "平台账号"} · {selectedUser.id}
                </div>
              </div>
            </div>
            <div className="chip-row">
              {userRoles.length ? userRoles.map((role) => (
                <span className="chip" key={role.id}>
                  <strong>{role.name}</strong>
                  <span className="mono">{role.code}</span>
                  <Badge tone="neutral">{SCOPE_LABELS[role.scopeType]}</Badge>
                </span>
              )) : <span className="muted">没有角色 · 仅自助能力</span>}
            </div>
            <div className="divider" />
            <div className="chip-row">
              <span className="chip">数据范围：</span>
              {scopeTypes.length ? scopeTypes.map((scope) => (
                <span className="chip" key={scope}><strong>{SCOPE_LABELS[scope]}</strong></span>
              )) : <span className="chip"><strong>仅本人</strong></span>}
            </div>
          </div>
        ) : <EmptyState title="没有可模拟的用户" description="当前身份的数据范围内没有用户。" />}
      </div>

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="card-head"><div><h2 className="card-title">权限点判定</h2><p className="card-sub">选择权限点，查看是否由角色授予</p></div></div>
          <div className="card-body">
            <div className="field">
              <label className="field-label" htmlFor="simulator-permission">权限点</label>
              <select
                id="simulator-permission"
                className="select"
                aria-label="模拟权限点"
                value={permissionCode}
                onChange={(event) => setPermissionCode(event.target.value)}
              >
                {PERMISSIONS.map((permission) => (
                  <option key={permission.code} value={permission.code}>{permission.name} · {permission.code}</option>
                ))}
              </select>
            </div>
            <div className={`simulator-result ${allowed ? "allowed" : "denied"}`} style={{ marginTop: 14 }} data-testid="simulator-result">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                <div>
                  <div className="role-name">{selectedPermission?.name ?? permissionCode}</div>
                  <div className="role-code">{permissionCode}</div>
                </div>
                <Badge tone={allowed ? "success" : "danger"}>{allowed ? "允许" : "拒绝"}</Badge>
              </div>
              <div className="divider" />
              <div style={{ color: "var(--muted)", fontSize: 11.5 }}>
                {allowed
                  ? `来源角色：${grantingRoles.map((role) => role.name).join("、")}`
                  : "当前用户没有任何角色授予该权限点。"}
              </div>
              {selectedPermission && !selectedPermission.assignable ? (
                <div style={{ marginTop: 8 }}><Badge tone="warning">预留权限 · V2 不可分配</Badge></div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><div><h2 className="card-title">接口模拟</h2><p className="card-sub">选择一个管理接口，模拟所需权限点</p></div></div>
          <div className="card-body">
            <div className="field">
              <label className="field-label" htmlFor="simulator-operation">接口</label>
              <select
                id="simulator-operation"
                className="select"
                aria-label="模拟接口"
                value={operationLabel}
                onChange={(event) => setOperationLabel(event.target.value)}
              >
                {OPERATIONS.map((item) => <option key={item.label} value={item.label}>{item.label}</option>)}
              </select>
            </div>
            <div className={`simulator-result ${operationAllowed ? "allowed" : "denied"}`} style={{ marginTop: 14 }} data-testid="simulator-operation-result">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                <div>
                  <div className="role-name">{operationAllowed ? "允许访问" : "权限不足"}</div>
                  <div className="role-code mono">{operation.permission}</div>
                </div>
                <Badge tone={operationAllowed ? "success" : "danger"}>{operationAllowed ? "ALLOW" : "DENY"}</Badge>
              </div>
              <div className="divider" />
              <div style={{ color: "var(--muted)", fontSize: 11.5 }}>
                后端仍会校验机构上下文与数据范围；本模拟仅验证权限点。
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head"><div><h2 className="card-title">角色来源</h2><p className="card-sub">当前用户角色与权限点数量</p></div></div>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>角色</th><th>数据范围</th><th>权限点</th><th>是否授予当前权限</th></tr></thead>
            <tbody>
              {userRoles.length ? userRoles.map((role) => (
                <tr key={role.id}>
                  <td><div className="user-name">{role.name}</div><div className="user-sub mono">{role.code}</div></td>
                  <td><Badge tone="neutral">{SCOPE_LABELS[role.scopeType]}</Badge></td>
                  <td>{role.permissionCodes.length}</td>
                  <td>{role.permissionCodes.includes(permissionCode) ? <Badge tone="success">是</Badge> : <Badge tone="neutral">否</Badge>}</td>
                </tr>
              )) : <tr><td colSpan={4}><EmptyState title="没有角色" description="该用户是学员或未分配角色。" /></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
