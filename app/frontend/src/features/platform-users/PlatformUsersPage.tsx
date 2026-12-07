"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Avatar, Badge, StatusBadge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { getInstitutionName, getPrimaryRole, getUserStatusKey } from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";

export function PlatformUsersPage() {
  const { users, can, roleNameForUser } = useMockStore();
  const [query, setQuery] = useState("");

  const platformUsers = useMemo(() => users.filter((user) => {
    const isPlatform = user.userType === "platform";
    const isAdmin = user.roles.some((role) => role.roleCode === "institution_admin");
    return isPlatform || isAdmin;
  }).filter((user) => {
    if (!query.trim()) return true;
    return [user.nickname, user.email, user.mobile, user.id].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  }), [query, users]);

  const operators = platformUsers.filter((user) => user.userType === "platform").length;
  const admins = platformUsers.length - operators;

  return (
    <div data-testid="platform-users-page">
      <PageHeader
        title="平台用户"
        subtitle="平台运营与机构管理员的统一入口；普通机构员工在机构用户中管理。"
        actions={can("platform:user:create") ? (
          <Link className="btn btn-primary" href="/platform-users/new"><Icon name="plus" size={15} />创建平台用户</Link>
        ) : <span className="chip">只读身份</span>}
      />
      <div className="grid grid-4">
        <StatCard label="平台账号" value={platformUsers.length} icon="user" foot="平台运营 + 机构管理员" />
        <StatCard label="平台运营" value={operators} icon="key" tone="blue" foot="只读为主" />
        <StatCard label="机构管理员" value={admins} icon="building" tone="violet" foot="每机构至少一个" />
        <StatCard label="全局停用保护" value={1} icon="lock" tone="amber" foot="最后管理员不变量" />
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <div className="search">
            <Icon name="search" size={15} />
            <input className="input" aria-label="搜索平台用户" placeholder="搜索平台用户…" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <span className="spacer" />
          <span className="chip">平台角色由平台管理员分配</span>
        </div>
        <div className="table-wrap">
          <table className="data" data-testid="platform-users-table">
            <thead><tr><th>用户</th><th>类型</th><th>平台角色</th><th>范围</th><th>状态</th><th>最近登录</th><th>操作</th></tr></thead>
            <tbody>
              {platformUsers.length ? platformUsers.map((user) => {
                const primary = getPrimaryRole(user);
                const isPlatform = user.userType === "platform";
                const typeLabel = isPlatform ? (user.roles[0]?.roleCode === "platform_admin" ? "平台管理员" : "平台运营") : "机构管理员";
                return (
                  <tr key={user.id} data-testid={`platform-user-row-${user.id}`}>
                    <td><div className="user-cell"><Avatar name={user.nickname} color={user.avatarColor} /><div className="user-meta"><div className="user-name">{user.nickname}</div><div className="user-sub">{user.email}</div></div></div></td>
                    <td><Badge tone={isPlatform ? "info" : "violet"}>{typeLabel}</Badge></td>
                    <td>{primary ? <span className="chip"><strong>{roleNameForUser(user, primary.roleCode)}</strong></span> : "—"}</td>
                    <td className="muted">{isPlatform ? "平台全部" : getInstitutionName(user.institutionId)}</td>
                    <td><StatusBadge status={getUserStatusKey(user)} /></td>
                    <td className="muted nowrap">{user.lastLoginAt ?? "—"}</td>
                    <td><Link className="btn btn-sm btn-ghost" href={`/users/${user.id}`}><Icon name="eye" size={14} />查看</Link></td>
                  </tr>
                );
              }) : <tr><td colSpan={7}><EmptyState title="暂无平台用户" description="当前 Mock 数据中没有平台运营或机构管理员。" /></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
