"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Avatar, ScopePill, StatusBadge } from "@/components/Badge";
import { Drawer } from "@/components/Drawer";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { maskMobile, orgLine } from "@/lib/format";
import {
  CAMPUSES,
  getCampusName,
  getDepartmentName,
  getInstitutionName,
  getPrimaryRole,
  getUserStatusKey
} from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";
import type { User } from "@/lib/types";

export function UsersPage() {
  const { persona, visibleUsers, visibleRoles, can, canSeeSensitive, disableMembership, roleNameForUser } = useMockStore();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [campusFilter, setCampusFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [disableTarget, setDisableTarget] = useState<User | null>(null);
  const pageSize = 8;

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return visibleUsers.filter((user) => {
      if (keyword) {
        const haystack = [user.nickname, user.realName, user.mobile, user.email, user.staffNo, user.id].join(" ").toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      if (roleFilter && !user.roles.some((role) => role.roleCode === roleFilter)) return false;
      if (campusFilter && user.campusId !== campusFilter) return false;
      if (statusFilter && getUserStatusKey(user) !== statusFilter) return false;
      return true;
    });
  }, [campusFilter, query, roleFilter, statusFilter, visibleUsers]);

  useEffect(() => {
    setPage(1);
  }, [query, roleFilter, campusFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageUsers = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const roleOptions = useMemo(() => {
    const seen = new Set<string>();
    return visibleRoles
      .filter((role) => role.institutionId === persona.institutionId || persona.id === "platform_admin" || persona.id === "platform_operator")
      .filter((role) => {
        if (seen.has(role.code)) return false;
        seen.add(role.code);
        return true;
      });
  }, [persona.id, persona.institutionId, visibleRoles]);

  const campusOptions = CAMPUSES.filter((campus) => !persona.institutionId || campus.institutionId === persona.institutionId);

  return (
    <div data-testid="users-page">
      <PageHeader
        title="机构用户"
        subtitle="在当前机构上下文中管理员工、角色与数据范围；列表按权限自动裁剪。"
        actions={
          <>
            <Link className="btn" href="/roles">
              <Icon name="shield" size={15} />
              角色管理
            </Link>
            {can("audit:log:read") ? (
              <Link className="btn btn-ghost" href="/audit">
                <Icon name="scroll" size={15} />
                审计
              </Link>
            ) : null}
          </>
        }
      />

      <div className="card">
        <div className="toolbar">
          <div className="search">
            <Icon name="search" size={15} />
            <input
              className="input"
              aria-label="搜索用户"
              placeholder="搜索姓名、手机号、职员编号…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <select className="select" aria-label="角色筛选" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} style={{ width: 150 }}>
            <option value="">全部角色</option>
            {roleOptions.map((role) => <option key={role.id} value={role.code}>{role.name}</option>)}
          </select>
          <select className="select" aria-label="校区筛选" value={campusFilter} onChange={(event) => setCampusFilter(event.target.value)} style={{ width: 140 }}>
            <option value="">全部校区</option>
            {campusOptions.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
          </select>
          <select className="select" aria-label="状态筛选" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} style={{ width: 130 }}>
            <option value="">全部状态</option>
            <option value="active">启用</option>
            <option value="membership">任职停用</option>
            <option value="disabled">账号停用</option>
          </select>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setQuery("");
              setRoleFilter("");
              setCampusFilter("");
              setStatusFilter("");
            }}
          >
            重置
          </button>
          <span className="spacer" />
          {can("user:account:create") ? (
            <Link className="btn btn-primary" href="/users/new">
              <Icon name="plus" size={15} />
              新建用户
            </Link>
          ) : (
            <span className="chip">只读身份</span>
          )}
        </div>

        <div className="table-wrap">
          <table className="data users-table" data-testid="users-table">
            <thead>
              <tr>
                <th>用户</th>
                <th>机构 / 任职</th>
                <th>主岗位</th>
                <th>数据范围</th>
                <th>状态</th>
                <th>最近登录</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {pageUsers.length ? (
                pageUsers.map((user) => {
                  const primary = getPrimaryRole(user);
                  const sensitive = canSeeSensitive;
                  const statusKey = getUserStatusKey(user);
                  return (
                    <tr key={user.id} data-testid={`user-row-${user.id}`}>
                      <td>
                        <div className="user-cell">
                          <Avatar name={user.nickname} color={user.avatarColor} />
                          <div className="user-meta">
                            <div className="user-name">
                              {user.nickname}
                              {user.userType === "learner" ? <span className="badge badge-neutral" style={{ marginLeft: 6 }}>学员</span> : null}
                            </div>
                            <div className="user-sub">
                              {sensitive ? user.mobile : maskMobile(user.mobile)} · {user.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="user-name" style={{ fontWeight: 550 }}>
                          {orgLine(user, { institution: getInstitutionName, campus: getCampusName, department: getDepartmentName })}
                        </div>
                        <div className="user-sub">{user.staffNo ?? "—"}</div>
                      </td>
                      <td>
                        {primary ? (
                          <span className="chip">
                            <strong>{roleNameForUser(user, primary.roleCode)}</strong>
                            {primary.primary ? " · 主岗位" : ""}
                          </span>
                        ) : (
                          <span className="muted">学员</span>
                        )}
                      </td>
                      <td>{primary ? <ScopePill scopeType={primary.scopeType} label={primary.scopeLabel} /> : <span className="muted">仅本人</span>}</td>
                      <td><StatusBadge status={statusKey} /></td>
                      <td className="muted nowrap">{user.lastLoginAt ?? "—"}</td>
                      <td>
                        <div className="table-actions">
                          <Link className="btn btn-sm btn-ghost" href={`/users/${user.id}`}>
                            <Icon name="eye" size={14} /> 查看
                          </Link>
                          {can("user:account:update") ? (
                            <Link className="btn btn-sm btn-ghost" href={`/users/new?edit=${user.id}`}>
                              <Icon name="edit" size={14} /> 编辑
                            </Link>
                          ) : null}
                          {can("user:account:disable") && user.userType !== "learner" && user.nickname !== persona.name ? (
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => setDisableTarget(user)}>
                              <Icon name="power" size={14} /> 停用
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7}>
                    <EmptyState title="没有匹配的用户" description="调整筛选条件，或切换到有数据范围的演示身份。" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span>共 {filtered.length} 条 · 第 {currentPage} / {totalPages} 页</span>
          <div className="page-btns">
            <button type="button" className="page-btn" disabled={currentPage <= 1} onClick={() => setPage((prev) => Math.max(1, prev - 1))}>
              上一页
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
              <button
                type="button"
                key={pageNumber}
                className={`page-btn ${pageNumber === currentPage ? "active" : ""}`}
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
            <button type="button" className="page-btn" disabled={currentPage >= totalPages} onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}>
              下一页
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-3" style={{ marginTop: 16 }}>
        <div className="card card-hover"><div className="card-body"><div className="stat-label">范围说明</div><div className="role-name" style={{ marginTop: 6 }}>{persona.id === "platform_admin" || persona.id === "platform_operator" ? "平台全部机构" : persona.scope}</div><div className="role-desc">列表只包含当前身份范围节点内的任职记录；不会因为前端筛选而扩大后端数据范围。</div></div></div>
        <div className="card card-hover"><div className="card-body"><div className="stat-label">敏感字段</div><div className="role-name" style={{ marginTop: 6 }}>{canSeeSensitive ? "完整显示" : "已脱敏"}</div><div className="role-desc">手机号与邮箱按 <span className="mono">user:sensitive:read</span> 权限决定是否脱敏；无权限角色只能看到掩码。</div></div></div>
        <div className="card card-hover"><div className="card-body"><div className="stat-label">停用语义</div><div className="role-name" style={{ marginTop: 6 }}>任职停用 ≠ 账号停用</div><div className="role-desc">机构接口只停用本机构任职；全局账号停用由平台管理员执行，会影响本人自助和其他机构任职。</div></div></div>
      </div>

      <Drawer
        open={Boolean(disableTarget)}
        title="停用机构任职"
        subtitle={disableTarget ? `仅停用 ${disableTarget.nickname} 在当前机构的任职，不影响本人自助与其他机构任职。` : undefined}
        onClose={() => setDisableTarget(null)}
      >
        {disableTarget ? (
          <>
            <div className="detail-list">
              <div className="k">目标用户</div><div className="v">{disableTarget.nickname}（{disableTarget.id}）</div>
              <div className="k">机构</div><div className="v">{getInstitutionName(disableTarget.institutionId)}</div>
              <div className="k">影响</div><div className="v">本机构管理访问返回 <span className="mono">MEMBERSHIP_DISABLED</span></div>
              <div className="k">不受影响</div><div className="v">本人自助、其他机构任职</div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  disableMembership(disableTarget.id);
                  setDisableTarget(null);
                }}
              >
                确认停用
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setDisableTarget(null)}>取消</button>
            </div>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
