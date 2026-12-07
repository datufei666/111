"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Avatar, Badge, ScopePill } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { getInstitutionName, SCOPE_LABELS } from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";

export function RolesPage() {
  const { persona, visibleRoles, can } = useMockStore();
  const [query, setQuery] = useState("");
  const [institutionFilter, setInstitutionFilter] = useState("");

  const roles = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return visibleRoles.filter((role) => {
      if (institutionFilter && role.institutionId !== institutionFilter) return false;
      if (!keyword) return true;
      return [role.name, role.code, role.description].join(" ").toLowerCase().includes(keyword);
    });
  }, [institutionFilter, query, visibleRoles]);

  const builtIn = roles.filter((role) => role.builtIn).length;
  const custom = roles.length - builtIn;
  const totalUsers = roles.reduce((sum, role) => sum + role.userCount, 0);
  const institutionOptions = Array.from(new Set(visibleRoles.map((role) => role.institutionId).filter(Boolean))) as string[];

  return (
    <div data-testid="roles-page">
      <PageHeader
        title="角色管理"
        subtitle="平台角色内置只读；机构可组合权限点创建自定义角色。角色变更会立即失效绑定用户缓存。"
        actions={
          <>
            {can("permission:catalog:read") ? (
              <Link className="btn" href="/permission-catalog">
                <Icon name="layers" size={15} /> 权限目录
              </Link>
            ) : null}
            {can("role:definition:manage") ? (
              <Link className="btn btn-primary" href="/roles/new">
                <Icon name="plus" size={15} /> 新建角色
              </Link>
            ) : (
              <span className="chip">只读身份</span>
            )}
          </>
        }
      />

      <div className="grid grid-4">
        <StatCard label="角色总数" value={roles.length} icon="shield" tone="violet" foot="当前机构范围" />
        <StatCard label="内置角色" value={builtIn} icon="layers" tone="blue" foot="不可删除/停用" />
        <StatCard label="自定义角色" value={custom} icon="edit" tone="amber" foot="机构自行组合权限" />
        <StatCard label="绑定用户" value={totalUsers} icon="users" foot="含主岗位与附加角色" />
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <div className="search">
            <Icon name="search" size={15} />
            <input className="input" aria-label="搜索角色" placeholder="搜索角色名称或编码…" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          {persona.id === "platform_admin" || persona.id === "platform_operator" ? (
            <select className="select" aria-label="机构筛选" value={institutionFilter} onChange={(event) => setInstitutionFilter(event.target.value)} style={{ width: 220 }}>
              <option value="">全部机构</option>
              {institutionOptions.map((institutionId) => <option key={institutionId} value={institutionId}>{getInstitutionName(institutionId)}</option>)}
            </select>
          ) : null}
          <span className="spacer" />
          <span className="chip">内置角色受保护</span>
        </div>
        <div className="table-wrap">
          <table className="data" data-testid="roles-table">
            <thead>
              <tr>
                <th>角色</th><th>类型</th><th>机构</th><th>数据范围</th><th>权限</th><th>用户</th><th>状态</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              {roles.length ? roles.map((role) => (
                <tr key={role.id} data-testid={`role-row-${role.id}`}>
                  <td>
                    <div className="user-cell">
                      <Avatar name={role.name} color={role.builtIn ? "#8b5cf6" : "#f59e0b"} />
                      <div className="user-meta">
                        <div className="user-name">{role.name}</div>
                        <div className="user-sub mono">{role.code}</div>
                      </div>
                    </div>
                  </td>
                  <td><Badge tone={role.builtIn ? "violet" : "warning"}>{role.builtIn ? "内置角色" : "自定义"}</Badge></td>
                  <td className="muted">{role.institutionId ? getInstitutionName(role.institutionId) : "平台"}</td>
                  <td><ScopePill scopeType={role.scopeType} label={SCOPE_LABELS[role.scopeType]} /></td>
                  <td><span className="chip"><strong>{role.permissionCodes.length}</strong> 权限点</span></td>
                  <td className="muted">{role.userCount} 人</td>
                  <td>{role.status === "active" ? <Badge tone="success">启用</Badge> : <Badge tone="warning">停用</Badge>}</td>
                  <td>
                    <div className="table-actions">
                      <Link className="btn btn-sm btn-ghost" href={`/roles/${role.id}`}>
                        <Icon name="eye" size={14} /> 查看
                      </Link>
                      {can("role:definition:manage") && !role.builtIn ? (
                        <Link className="btn btn-sm btn-ghost" href={`/roles/${role.id}`}>
                          <Icon name="edit" size={14} /> 编辑
                        </Link>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={8}><EmptyState title="暂无角色" description="当前范围内没有可展示的角色。" /></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-3" style={{ marginTop: 16 }}>
        <div className="card card-hover"><div className="card-body"><div className="stat-label">防提权</div><div className="role-name" style={{ marginTop: 6 }}>权限子集校验</div><div className="role-desc">机构管理员只能选择自己拥有的权限点；数据范围不能超过自身节点集合。</div></div></div>
        <div className="card card-hover"><div className="card-body"><div className="stat-label">预留能力</div><div className="role-name" style={{ marginTop: 6 }}>V2 不可分配</div><div className="role-desc">课程、订单、退款、工单等业务权限点只做目录预留，角色编辑器会禁用。</div></div></div>
        <div className="card card-hover"><div className="card-body"><div className="stat-label">删除策略</div><div className="role-name" style={{ marginTop: 6 }}>软删除 + 占用保护</div><div className="role-desc">有绑定或作为主岗位的角色不能删除；删除后编码不可复用。</div></div></div>
      </div>
    </div>
  );
}
