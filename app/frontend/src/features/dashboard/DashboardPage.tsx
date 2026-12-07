"use client";

import Link from "next/link";
import { Badge, Avatar } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon, type IconName } from "@/components/Icon";
import { StatCard } from "@/components/StatCard";
import { getInstitutionName } from "@/lib/mock-data";
import { permissionCodesForPersona, personaRoleNames } from "@/lib/permissions";
import { useMockStore } from "@/lib/store";
import type { AuditLog } from "@/lib/types";

function auditBadge(log: AuditLog) {
  if (log.result === "denied") return <Badge tone="danger">{log.errorCode ?? "拒绝"}</Badge>;
  if (log.result === "error") return <Badge tone="warning">失败</Badge>;
  return <Badge tone="success">成功</Badge>;
}

export function DashboardPage() {
  const { persona, visibleUsers, visibleRoles, visibleAudit, can } = useMockStore();
  const auditAllowed = can("audit:log:read");
  const logs = auditAllowed ? visibleAudit : [];
  const recent = logs.slice(0, 6);
  const denied = logs.filter((log) => log.result === "denied").length;
  const permissionCodes = permissionCodesForPersona(persona);
  const roleNames = personaRoleNames(persona);

  const quickActions: Array<{ href: string; icon: IconName; title: string; sub: string; permission: string }> = [
    { href: "/users/new", icon: "users" as IconName, title: "创建机构用户", sub: "绑定校区、部门、角色与数据范围", permission: "user:account:create" },
    { href: "/platform-users/new", icon: "user" as IconName, title: "创建平台用户", sub: "平台运营或机构管理员账号", permission: "platform:user:create" },
    { href: "/roles", icon: "shield" as IconName, title: "管理角色权限", sub: "机构自定义角色与权限点组合", permission: "role:definition:manage" },
    { href: "/audit", icon: "scroll" as IconName, title: "查看审计日志", sub: "追踪创建、撤角、停用与拒绝事件", permission: "audit:log:read" }
  ].filter((item) => can(item.permission));

  return (
    <div data-testid="dashboard-page">
      <div className="hero-band">
        <div className="eyebrow">Permission Center</div>
        <h1>权限工作台</h1>
        <p>
          以 <strong style={{ color: "var(--text)" }}>{persona.title}</strong> 身份进入。每个新用户从创建起就受角色、数据范围与最后管理员保护约束；前端隐藏只影响展示，后端仍会独立校验。
        </p>
        <div className="hero-actions">
          <Link className="btn btn-primary" href="/me/permissions">
            <Icon name="key" size={15} />
            查看我的权限
          </Link>
          <Link className="btn" href="/me/permissions">
            <Icon name="refresh" size={15} />
            切换演示身份
          </Link>
          {auditAllowed ? (
            <Link className="btn btn-ghost" href="/audit">
              <Icon name="scroll" size={15} />
              审计动态
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid grid-4">
        <StatCard label="用户可见范围" value={visibleUsers.length} icon="users" foot="按当前身份与数据范围过滤" />
        <StatCard label="启用角色" value={visibleRoles.filter((role) => role.status === "active").length} icon="shield" tone="violet" foot="平台角色 + 机构角色" />
        <StatCard label="可分配权限" value={permissionCodes.length} icon="key" tone="blue" foot="V2 已实现、可分配的权限点" />
        <StatCard label="拒绝事件" value={denied} icon="lock" tone="red" foot="当前范围内审计记录" />
      </div>

      <div className="grid grid-main" style={{ marginTop: 16 }}>
        <div className="card card-hover">
          <div className="card-head">
            <div>
              <h2 className="card-title">最近审计动态</h2>
              <p className="card-sub">创建、角色变更、停用与权限拒绝</p>
            </div>
            {auditAllowed ? (
              <Link className="btn btn-sm btn-ghost" href="/audit">
                全部日志 <Icon name="arrowRight" size={14} />
              </Link>
            ) : (
              <Badge tone="neutral">无审计权限</Badge>
            )}
          </div>
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table className="data">
              <thead>
                <tr>
                  <th>动作</th>
                  <th>操作者</th>
                  <th>目标</th>
                  <th>机构</th>
                  <th>结果</th>
                  <th>时间</th>
                </tr>
              </thead>
              <tbody>
                {recent.length ? (
                  recent.map((log) => (
                    <tr key={log.id}>
                      <td className="nowrap">
                        <Badge tone={log.result === "denied" ? "danger" : "info"}>{log.actionLabel}</Badge>
                      </td>
                      <td>
                        <span className="user-name">{log.operator}</span>
                        <div className="user-sub">{log.operatorRole}</div>
                      </td>
                      <td>{log.target}</td>
                      <td className="muted">{getInstitutionName(log.institutionId)}</td>
                      <td>{auditBadge(log)}</td>
                      <td className="muted nowrap">{log.time}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState title="暂无审计事件" description={auditAllowed ? "当前身份的数据范围内还没有可展示记录。" : "当前身份没有审计查看权限。"} />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card card-hover">
            <div className="card-head">
              <div>
                <h2 className="card-title">当前权限边界</h2>
                <p className="card-sub">身份、角色与数据范围</p>
              </div>
            </div>
            <div className="card-body tight">
              <div className="user-cell" style={{ marginBottom: 14 }}>
                <Avatar name={persona.name} color={persona.avatarColor} size="lg" />
                <div className="user-meta">
                  <div className="user-name" style={{ fontSize: 15 }}>{persona.name}</div>
                  <div className="user-sub">{persona.title} · {persona.scope}</div>
                  <div className="chip-row" style={{ marginTop: 7 }}>
                    {roleNames.map((name) => <span className="chip" key={name}>{name}</span>)}
                  </div>
                </div>
              </div>
              <div className="summary-line"><span className="k">数据范围</span><span className="v">{persona.scope}</span></div>
              <div className="summary-line"><span className="k">权限点</span><span className="v">{permissionCodes.length} 项</span></div>
              <div className="summary-line"><span className="k">机构上下文</span><span className="v">{persona.institutionId ? getInstitutionName(persona.institutionId) : persona.id === "learner" ? "本人" : "全部机构"}</span></div>
              <div className="summary-line"><span className="k">预留业务能力</span><span className="v" style={{ color: "var(--amber)" }}>V2 不可分配</span></div>
            </div>
          </div>

          <div className="card card-hover">
            <div className="card-head">
              <div>
                <h2 className="card-title">鉴权链路</h2>
                <p className="card-sub">从身份到数据范围</p>
              </div>
            </div>
            <div className="card-body tight">
              <div className="map-flow">
                <span className="map-node"><strong>身份</strong>受信网关</span>
                <span className="map-arrow">→</span>
                <span className="map-node"><strong>角色</strong>平台 + 机构</span>
                <span className="map-arrow">→</span>
                <span className="map-node"><strong>范围</strong>节点并集</span>
                <span className="map-arrow">→</span>
                <span className="map-node"><strong>接口</strong>权限点校验</span>
              </div>
              <div style={{ marginTop: 14, color: "var(--faint)", fontSize: 11, lineHeight: 1.6 }}>
                请求先校验 <span className="mono">X-User-Id</span>，再解析机构上下文、角色绑定与范围节点；任何一步失败都默认拒绝，并写入审计或安全指标。
              </div>
            </div>
          </div>
        </div>
      </div>

      {quickActions.length ? (
        <div className="grid grid-4" style={{ marginTop: 16 }}>
          {quickActions.map((item) => (
            <Link className="card card-hover" key={item.href} href={item.href} style={{ display: "block", padding: "17px 18px" }}>
              <div className="stat-icon" style={{ marginBottom: 12 }}>
                <Icon name={item.icon} />
              </div>
              <div className="role-name">{item.title}</div>
              <div className="role-desc" style={{ minHeight: 0, margin: "5px 0 0" }}>{item.sub}</div>
              <div className="role-foot" style={{ marginTop: 13 }}>
                <span>进入</span>
                <Icon name="arrowRight" size={14} />
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
