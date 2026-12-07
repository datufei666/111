"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Avatar, Badge, ScopePill, StatusBadge } from "@/components/Badge";
import { Drawer } from "@/components/Drawer";
import { EmptyState } from "@/components/EmptyState";
import { ForbiddenView } from "@/components/ForbiddenView";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { maskEmail, maskMobile, orgLine } from "@/lib/format";
import {
  getCampusName,
  getDepartmentName,
  getInstitutionName,
  getPrimaryRole,
  getRole,
  getUserStatusKey
} from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";
import type { AuditLog, Persona, User } from "@/lib/types";

interface UserDetailViewProps {
  user: User;
  persona: Persona;
  canUpdate: boolean;
  canDisable: boolean;
  canSeeSensitive: boolean;
  roleNameForUser: (user: User, roleCode: string) => string;
  auditLogs: AuditLog[];
  onDisable: () => void;
}

export function UserDetailView({
  user,
  persona,
  canUpdate,
  canDisable,
  canSeeSensitive,
  roleNameForUser,
  auditLogs,
  onDisable
}: UserDetailViewProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const primary = getPrimaryRole(user);
  const related = auditLogs.filter((log) => log.target.includes(user.nickname)).slice(0, 5);
  const statusKey = getUserStatusKey(user);

  return (
    <div data-testid="user-detail-page">
      <PageHeader
        title={user.nickname}
        subtitle={`${roleNameForUser(user, primary?.roleCode ?? "")} · ${orgLine(user, { institution: getInstitutionName, campus: getCampusName, department: getDepartmentName })}`}
        actions={
          <>
            <Link className="btn btn-ghost" href="/users">
              <Icon name="arrowLeft" size={15} /> 返回列表
            </Link>
            {canUpdate ? (
              <Link className="btn" href={`/users/new?edit=${user.id}`}>
                <Icon name="edit" size={15} /> 编辑
              </Link>
            ) : null}
            {canDisable && user.nickname !== persona.name ? (
              <button type="button" className="btn btn-danger" onClick={() => setDrawerOpen(true)}>
                <Icon name="power" size={15} /> 停用任职
              </button>
            ) : null}
          </>
        }
      />

      <div className="grid grid-main">
        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <div><h2 className="card-title">基础信息</h2><p className="card-sub">平台账号与个人资料</p></div>
              <StatusBadge status={statusKey} />
            </div>
            <div className="card-body tight">
              <div className="user-cell" style={{ marginBottom: 16 }}>
                <Avatar name={user.nickname} color={user.avatarColor} size="lg" />
                <div className="user-meta">
                  <div className="user-name" style={{ fontSize: 18 }}>{user.nickname}</div>
                  <div className="user-sub">{user.realName || "未填写真实姓名"} · {user.id}</div>
                </div>
              </div>
              <div className="detail-list">
                <div className="k">手机号</div><div className="v">{canSeeSensitive ? user.mobile : maskMobile(user.mobile)}</div>
                <div className="k">邮箱</div><div className="v">{canSeeSensitive ? user.email : maskEmail(user.email)}</div>
                <div className="k">性别</div><div className="v">{user.gender === "female" ? "女" : user.gender === "male" ? "男" : "—"}</div>
                <div className="k">生日</div><div className="v">{user.birthday || "—"}</div>
                <div className="k">创建时间</div><div className="v">{user.createdAt}</div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div><h2 className="card-title">任职与数据范围</h2><p className="card-sub">机构、校区、部门与主岗位</p></div></div>
            <div className="card-body tight">
              <div className="detail-list">
                <div className="k">机构</div><div className="v">{user.institutionId ? getInstitutionName(user.institutionId) : "平台账号"}</div>
                <div className="k">校区</div><div className="v">{user.campusId ? getCampusName(user.campusId) : "机构级 / 不适用"}</div>
                <div className="k">部门</div><div className="v">{user.deptId ? getDepartmentName(user.deptId) : "—"}</div>
                <div className="k">职员编号</div><div className="v mono">{user.staffNo || "—"}</div>
                <div className="k">主岗位</div><div className="v">{primary ? roleNameForUser(user, primary.roleCode) : "学员"}</div>
                <div className="k">任职状态</div><div className="v">{user.membershipStatus === "disabled" ? "任职停用" : "启用"}</div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div><h2 className="card-title">角色与权限</h2><p className="card-sub">主岗位 + 附加角色；权限取并集</p></div></div>
            <div className="card-body">
              {user.roles.length ? (
                <div className="grid grid-2">
                  {user.roles.map((ref) => {
                    const role = getRole(user.institutionId, ref.roleCode);
                    return (
                      <div className="card card-hover" key={`${ref.roleCode}-${ref.scopeType}`} style={{ padding: "15px 16px" }}>
                        <div className="role-card-top">
                          <div>
                            <div className="role-name">{roleNameForUser(user, ref.roleCode)}</div>
                            <div className="role-code">{ref.roleCode}</div>
                          </div>
                          {ref.primary ? <Badge tone="info">主岗位</Badge> : <Badge tone="neutral">附加</Badge>}
                        </div>
                        <div className="role-desc" style={{ minHeight: 0, margin: "9px 0 11px" }}>{role?.description ?? ""}</div>
                        <div className="chip-row">
                          <ScopePill scopeType={ref.scopeType} label={ref.scopeLabel} />
                          <span className="chip"><strong>{role?.permissionCodes.length ?? 0}</strong> 权限点</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState title="没有角色" description="该用户是学员，只拥有本人自助能力。" />
              )}
            </div>
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><div><h2 className="card-title">审计时间线</h2><p className="card-sub">与该用户相关的最近事件</p></div></div>
            <div className="card-body">
              {related.length ? (
                <div className="timeline">
                  {related.map((log) => (
                    <div className="timeline-item" key={log.id}>
                      <span className={`timeline-dot ${log.result === "denied" ? "danger" : ""}`} />
                      <div className="timeline-title">{log.actionLabel} · {log.operator}</div>
                      <div className="timeline-time">{log.time} · {log.errorCode ?? "成功"}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="暂无相关审计" description="当前范围内没有与该用户直接关联的事件。" />
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div><h2 className="card-title">安全提示</h2><p className="card-sub">停用与撤角的边界</p></div></div>
            <div className="card-body tight">
              <div className="chip-row">
                <span className="chip">任职停用 → <strong>MEMBERSHIP_DISABLED</strong></span>
                <span className="chip">账号停用 → <strong>ACCOUNT_DISABLED</strong></span>
              </div>
              <div style={{ marginTop: 12, color: "var(--faint)", fontSize: 11, lineHeight: 1.6 }}>
                机构管理员只能停用本机构任职；全局账号停用仅平台管理员可执行。最后管理员保护在停用和角色替换路径都会生效。
              </div>
            </div>
          </div>
        </div>
      </div>

      <Drawer open={drawerOpen} title="停用机构任职" subtitle={`仅影响 ${user.nickname} 在当前机构的任职。`} onClose={() => setDrawerOpen(false)}>
        <div className="detail-list">
          <div className="k">目标用户</div><div className="v">{user.nickname}（{user.id}）</div>
          <div className="k">机构</div><div className="v">{getInstitutionName(user.institutionId)}</div>
          <div className="k">错误码</div><div className="v mono">MEMBERSHIP_DISABLED</div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              onDisable();
              setDrawerOpen(false);
            }}
          >
            确认停用
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setDrawerOpen(false)}>取消</button>
        </div>
      </Drawer>
    </div>
  );
}

export function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const { users, visibleUsers, persona, can, canSeeSensitive, roleNameForUser, visibleAudit, disableMembership } = useMockStore();
  const user = users.find((item) => item.id === params.id);
  if (!user) return <EmptyState title="用户不存在" description="链接中的用户 ID 在 Mock 数据中找不到。" action={<Link className="btn btn-primary" href="/users">返回用户列表</Link>} />;
  if (!visibleUsers.some((item) => item.id === user.id)) return <ForbiddenView need="DATA_SCOPE_DENIED" from={`/users/${user.id}`} />;
  return (
    <UserDetailView
      user={user}
      persona={persona}
      canUpdate={can("user:account:update")}
      canDisable={can("user:account:disable")}
      canSeeSensitive={canSeeSensitive}
      roleNameForUser={roleNameForUser}
      auditLogs={visibleAudit}
      onDisable={() => disableMembership(user.id)}
    />
  );
}
