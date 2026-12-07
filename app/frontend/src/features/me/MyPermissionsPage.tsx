"use client";

import Link from "next/link";
import { Avatar, Badge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { getCampusName, getDepartmentName, getInstitutionName, getPermission, SCOPE_LABELS } from "@/lib/mock-data";
import { permissionCodesForPersona, personaRoleNames } from "@/lib/permissions";
import { useMockStore } from "@/lib/store";

export function MyPermissionsPage() {
  const { persona, can } = useMockStore();
  const codes = permissionCodesForPersona(persona);
  const roles = personaRoleNames(persona);
  const groups = Array.from(new Set(codes.map((code) => getPermission(code)?.domain).filter(Boolean))) as string[];

  return (
    <div data-testid="my-permissions-page">
      <PageHeader
        title="我的权限"
        subtitle="当前身份的有效角色、数据范围与权限点；这是前端展示口径，后端仍会独立校验。"
        actions={
          <>
            <Link className="btn" href="/">
              <Icon name="grid" size={15} /> 返回工作台
            </Link>
            {can("permission:catalog:read") ? (
              <Link className="btn btn-ghost" href="/permission-catalog">
                <Icon name="layers" size={15} /> 权限目录
              </Link>
            ) : null}
          </>
        }
      />
      <div className="grid grid-main">
        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <div><h2 className="card-title">当前身份</h2><p className="card-sub">受信网关注入身份后的授权上下文</p></div>
              <Badge tone="success">已认证</Badge>
            </div>
            <div className="card-body">
              <div className="user-cell" style={{ marginBottom: 16 }}>
                <Avatar name={persona.name} color={persona.avatarColor} size="lg" />
                <div className="user-meta">
                  <div className="user-name" style={{ fontSize: 20 }}>{persona.name}</div>
                  <div className="user-sub">{persona.title} · {persona.scope}</div>
                </div>
              </div>
              <p className="page-sub" style={{ marginTop: 0 }}>{persona.description}</p>
              <div className="chip-row" style={{ marginTop: 12 }}>
                {roles.map((role) => <span className="chip" key={role}><strong>{role}</strong>{SCOPE_LABELS[persona.id === "learner" ? "self" : persona.institutionId ? "institution" : "platform"]}</span>)}
              </div>
            </div>
          </div>

          {groups.length ? groups.map((domain) => {
            const items = codes.map((code) => getPermission(code)).filter((item) => item && item.domain === domain);
            return (
              <div className="card card-hover" key={domain}>
                <div className="card-head"><div><h2 className="card-title">{domain}</h2><p className="card-sub">{items.length} 个权限点</p></div></div>
                <div className="card-body tight">
                  <div className="chip-row">
                    {items.map((item) => item ? (
                      <span className="chip" key={item.code}>
                        <strong>{item.name}</strong>
                        <span className="mono">{item.code}</span>
                      </span>
                    ) : null)}
                  </div>
                </div>
              </div>
            );
          }) : <div className="card"><div className="card-body"><EmptyState title="没有管理权限点" description="学员只能访问公共课程和本人自助接口；任何管理接口都会返回 403。" /></div></div>}
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><div><h2 className="card-title">机构上下文</h2><p className="card-sub">数据范围节点</p></div></div>
            <div className="card-body tight">
              {persona.institutionId ? (
                <>
                  <div className="summary-line"><span className="k">机构</span><span className="v">{getInstitutionName(persona.institutionId)}</span></div>
                  <div className="summary-line"><span className="k">校区</span><span className="v">{persona.campusId ? getCampusName(persona.campusId) : "机构级"}</span></div>
                  <div className="summary-line"><span className="k">部门</span><span className="v">{persona.deptId ? getDepartmentName(persona.deptId) : "—"}</span></div>
                </>
              ) : (
                <div className="summary-line"><span className="k">范围</span><span className="v">{persona.id === "learner" ? "仅本人" : "平台全部"}</span></div>
              )}
              <div className="summary-line"><span className="k">权限点</span><span className="v">{codes.length} 项</span></div>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div><h2 className="card-title">边界说明</h2><p className="card-sub">原型中可见的约束</p></div></div>
            <div className="card-body tight">
              <div className="chip-row">
                <span className="chip">角色权限取并集</span>
                <span className="chip">数据范围取节点并集</span>
                <span className="chip">机构边界硬约束</span>
                <span className="chip">预留权限不可分配</span>
              </div>
              <div style={{ marginTop: 12, color: "var(--faint)", fontSize: 11, lineHeight: 1.6 }}>切换身份会按新权限重新渲染导航和按钮；如果直接访问无权限页面，会显示 403 并展示缺失的权限点。</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
