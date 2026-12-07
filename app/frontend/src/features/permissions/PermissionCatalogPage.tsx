"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { PERMISSIONS } from "@/lib/mock-data";
import { permissionCodesForPersona } from "@/lib/permissions";
import { useMockStore } from "@/lib/store";

export function PermissionCatalogPage() {
  const { persona } = useMockStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "assignable" | "reserved">("all");
  const myCodes = permissionCodesForPersona(persona);

  const permissions = useMemo(() => PERMISSIONS.filter((permission) => {
    if (persona.id === "platform_admin") return true;
    if (persona.id === "platform_operator") return permission.assignable;
    return permission.assignable && myCodes.includes(permission.code);
  }).filter((permission) => {
    if (filter === "assignable" && !permission.assignable) return false;
    if (filter === "reserved" && permission.assignable) return false;
    if (!query.trim()) return true;
    return [permission.code, permission.name, permission.domain, permission.description].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  }), [filter, myCodes, persona.id, query]);

  const assignable = permissions.filter((permission) => permission.assignable).length;
  const reserved = permissions.length - assignable;
  const domains = new Set(permissions.map((permission) => permission.domain)).size;

  return (
    <div data-testid="permission-catalog-page">
      <PageHeader
        title="权限目录"
        subtitle="权限点是授权的最小单位；编码采用领域:资源:动作三段式，预留业务能力在 V2 不可分配。"
        actions={<Link className="btn" href="/roles"><Icon name="shield" size={15} />返回角色</Link>}
      />
      <div className="grid grid-4">
        <StatCard label="目录权限点" value={permissions.length} icon="layers" tone="blue" foot="当前身份可见" />
        <StatCard label="可分配" value={assignable} icon="check" foot="可用于自定义角色" />
        <StatCard label="预留能力" value={reserved} icon="lock" tone="amber" foot="业务接口未在本期" />
        <StatCard label="领域" value={domains} icon="grid" tone="violet" foot="按业务域分组" />
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <div className="search">
            <Icon name="search" size={15} />
            <input className="input" aria-label="搜索权限" placeholder="搜索权限名称、编码或领域…" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <div className="tabs" style={{ display: "flex", gap: 6 }}>
            {(["all", "assignable", "reserved"] as const).map((key) => (
              <button
                key={key}
                type="button"
                className={`btn btn-sm ${filter === key ? "active" : "btn-ghost"}`}
                onClick={() => setFilter(key)}
              >
                {key === "all" ? "全部" : key === "assignable" ? "可分配" : "预留"}
              </button>
            ))}
          </div>
          <span className="spacer" />
          <span className="chip">机构管理员只看自身子集</span>
        </div>
        <div className="table-wrap">
          <table className="data" data-testid="permission-table">
            <thead><tr><th>权限编码</th><th>名称</th><th>领域</th><th>风险</th><th>状态</th><th>说明</th></tr></thead>
            <tbody>
              {permissions.length ? permissions.map((permission) => (
                <tr key={permission.code} data-testid={`permission-row-${permission.code}`}>
                  <td><div className="user-name mono">{permission.code}</div></td>
                  <td>{permission.name}</td>
                  <td className="muted">{permission.domain}</td>
                  <td>{permission.risk === "sensitive" ? <Badge tone="warning">敏感</Badge> : <Badge tone="neutral">普通</Badge>}</td>
                  <td>{permission.assignable ? <Badge tone="success">可分配</Badge> : <Badge tone="warning">预留</Badge>}</td>
                  <td className="muted">{permission.description}</td>
                </tr>
              )) : (
                <tr><td colSpan={6}><EmptyState title="没有可见权限点" description="当前身份没有可查看的权限目录子集。" /></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card card-hover" style={{ marginTop: 16 }}>
        <div className="card-body">
          <div className="stat-label">编码规范</div>
          <div className="role-name" style={{ marginTop: 6 }}>领域 : 资源 : 动作</div>
          <div className="role-desc">例如 <span className="mono">user:account:create</span> 表示用户领域、账号资源、创建动作。四段式编码、重复编码和已废弃编码不允许进入目录。</div>
        </div>
      </div>
    </div>
  );
}
