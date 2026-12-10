"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { INSTITUTIONS, PERMISSIONS, SCOPE_LABELS } from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";

const MAX_COMPARE_ROLES = 4;

export function PermissionMatrixPage() {
  const { persona, visibleRoles } = useMockStore();
  const [institutionId, setInstitutionId] = useState(persona.institutionId ?? "inst-1");
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("");

  const roleOptions = useMemo(
    () => visibleRoles.filter((role) => role.institutionId === institutionId),
    [institutionId, visibleRoles]
  );

  useEffect(() => {
    const defaults = roleOptions.filter((role) => role.builtIn).slice(0, 3);
    setSelectedRoleIds((prev) => {
      const valid = prev.filter((id) => roleOptions.some((role) => role.id === id));
      return valid.length ? valid : defaults.map((role) => role.id);
    });
  }, [roleOptions]);

  const selectedRoles = roleOptions.filter((role) => selectedRoleIds.includes(role.id));
  const domains = Array.from(new Set(PERMISSIONS.map((permission) => permission.domain)));
  const permissions = PERMISSIONS.filter((permission) => {
    if (domain && permission.domain !== domain) return false;
    if (!query.trim()) return true;
    return [permission.name, permission.code, permission.description].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const grouped = domains
    .map((item) => ({ domain: item, items: permissions.filter((permission) => permission.domain === item) }))
    .filter((group) => group.items.length > 0);
  const grantedCells = selectedRoles.reduce((sum, role) => sum + role.permissionCodes.length, 0);
  const reservedCount = PERMISSIONS.filter((permission) => !permission.assignable).length;

  function toggleRole(roleId: string) {
    setSelectedRoleIds((prev) => {
      if (prev.includes(roleId)) return prev.filter((id) => id !== roleId);
      if (prev.length >= MAX_COMPARE_ROLES) return prev;
      return [...prev, roleId];
    });
  }

  return (
    <div data-testid="permission-matrix-page">
      <PageHeader
        title="RBAC 权限矩阵"
        subtitle="按角色对比权限点、数据范围与内置/自定义边界；预留权限显示为不可分配。"
        actions={<Badge tone="info">最多对比 {MAX_COMPARE_ROLES} 个角色</Badge>}
      />

      <div className="grid grid-4">
        <StatCard label="对比角色" value={selectedRoles.length} icon="shield" tone="violet" foot={`当前机构 ${roleOptions.length} 个角色`} />
        <StatCard label="权限点" value={permissions.length} icon="layers" tone="blue" foot="当前筛选结果" />
        <StatCard label="已授予" value={grantedCells} icon="check" foot="所选角色权限点合计" />
        <StatCard label="预留权限" value={reservedCount} icon="lock" tone="amber" foot="V2 不可分配" />
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="toolbar">
          {persona.id === "platform_admin" || persona.id === "platform_operator" ? (
            <select className="select" aria-label="选择机构" value={institutionId} onChange={(event) => setInstitutionId(event.target.value)} style={{ width: 220 }}>
              {INSTITUTIONS.map((inst) => <option key={inst.id} value={inst.id}>{inst.name}</option>)}
            </select>
          ) : (
            <span className="chip">机构：{INSTITUTIONS.find((inst) => inst.id === institutionId)?.name}</span>
          )}
          <div className="search">
            <Icon name="search" size={15} />
            <input className="input" aria-label="搜索权限点" placeholder="搜索权限名称、编码…" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <select className="select" aria-label="选择权限领域" value={domain} onChange={(event) => setDomain(event.target.value)} style={{ width: 160 }}>
            <option value="">全部领域</option>
            {domains.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <span className="spacer" />
          <span className="chip">✓ 已授予 · — 未授予 · 预留不可分配</span>
        </div>

        <div className="card-body tight">
          <div className="chip-row" style={{ marginBottom: 14 }}>
            {roleOptions.map((role) => {
              const selected = selectedRoleIds.includes(role.id);
              const disabled = !selected && selectedRoleIds.length >= MAX_COMPARE_ROLES;
              return (
                <label key={role.id} className={`chip ${disabled ? "disabled" : ""}`} style={{ cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.45 : 1 }}>
                  <input
                    type="checkbox"
                    aria-label={`对比角色 ${role.name}`}
                    checked={selected}
                    disabled={disabled}
                    onChange={() => toggleRole(role.id)}
                    data-testid={`matrix-role-toggle-${role.code}`}
                    style={{ accentColor: "var(--accent)" }}
                  />
                  {role.name}
                  <span className="mono" style={{ fontSize: 10 }}>{role.code}</span>
                  {role.builtIn ? <Badge tone="violet">内置</Badge> : <Badge tone="warning">自定义</Badge>}
                </label>
              );
            })}
          </div>

          {selectedRoles.length ? (
            <div className="table-wrap matrix-wrap">
              <table className="data matrix-table">
                <thead>
                  <tr>
                    <th>权限点</th>
                    {selectedRoles.map((role) => (
                      <th key={role.id} style={{ textAlign: "center" }}>
                        <div>{role.name}</div>
                        <div className="user-sub mono">{role.code}</div>
                        <div style={{ marginTop: 4 }}><Badge tone="neutral">{SCOPE_LABELS[role.scopeType]}</Badge></div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grouped.map((group) => (
                    <Fragment key={group.domain}>
                      <tr>
                        <td colSpan={selectedRoles.length + 1} style={{ background: "rgba(148,163,184,.04)" }}>
                          <span className="eyebrow" style={{ margin: 0 }}>{group.domain}</span>
                        </td>
                      </tr>
                      {group.items.map((permission) => (
                        <tr key={permission.code} data-testid={`matrix-row-${permission.code}`}>
                          <td>
                            <div className="permission-name">{permission.name}</div>
                            <div className="permission-code">{permission.code}</div>
                          </td>
                          {selectedRoles.map((role) => {
                            const hasPermission = role.permissionCodes.includes(permission.code);
                            return (
                              <td key={`${role.id}-${permission.code}`} style={{ textAlign: "center" }} data-testid={`matrix-cell-${role.code}-${permission.code}`}>
                                {!permission.assignable ? (
                                  <span className="matrix-reserved">预留</span>
                                ) : hasPermission ? (
                                  <span className="matrix-yes">✓</span>
                                ) : (
                                  <span className="matrix-no">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="尚未选择角色" description="请在下方角色列表中勾选要对比的角色。" />
          )}
        </div>
      </div>

      <div className="grid grid-3" style={{ marginTop: 16 }}>
        {selectedRoles.map((role) => (
          <div className="card card-hover" key={role.id} data-testid={`matrix-summary-${role.code}`}>
            <div className="card-body">
              <div className="role-card-top">
                <div><div className="role-name">{role.name}</div><div className="role-code">{role.code}</div></div>
                <Badge tone={role.builtIn ? "violet" : "warning"}>{role.builtIn ? "内置" : "自定义"}</Badge>
              </div>
              <div className="role-desc" style={{ margin: "10px 0" }}>{role.description}</div>
              <div className="chip-row">
                <span className="chip"><strong>{role.permissionCodes.length}</strong> 权限点</span>
                <span className="chip"><strong>{role.userCount}</strong> 用户</span>
                <span className="chip"><strong>{SCOPE_LABELS[role.scopeType]}</strong></span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
