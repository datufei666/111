"use client";

import { useState } from "react";
import { Avatar, Badge } from "@/components/Badge";
import { Drawer } from "@/components/Drawer";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { CAMPUSES, DEPARTMENTS } from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";
import type { Institution } from "@/lib/types";

export function InstitutionsPage() {
  const { visibleInstitutions, users } = useMockStore();
  const [selected, setSelected] = useState<Institution | null>(null);

  const campuses = CAMPUSES.filter((campus) => visibleInstitutions.some((inst) => inst.id === campus.institutionId));
  const departments = DEPARTMENTS.filter((dept) => visibleInstitutions.some((inst) => inst.id === dept.institutionId));
  const selectedCampuses = selected ? CAMPUSES.filter((campus) => campus.institutionId === selected.id) : [];
  const selectedDepartments = selected ? DEPARTMENTS.filter((dept) => dept.institutionId === selected.id) : [];

  return (
    <div data-testid="institutions-page">
      <PageHeader
        title="机构与校区"
        subtitle="平台视角的机构、校区、部门只读视图；V2 不提供组织 CRUD。"
        actions={<span className="chip">组织只读</span>}
      />
      <div className="grid grid-4">
        <StatCard label="机构" value={visibleInstitutions.length} icon="building" tone="violet" foot="平台可管理范围" />
        <StatCard label="校区" value={campuses.length} icon="grid" tone="blue" foot="用于用户归属" />
        <StatCard label="部门" value={departments.length} icon="layers" foot="机构级 + 校区级" />
        <StatCard label="组织只读" value={1} icon="lock" tone="amber" foot="CRUD 不在 V2" />
      </div>

      <div className="grid grid-3" style={{ marginTop: 16 }}>
        {visibleInstitutions.map((inst) => {
          const instCampuses = CAMPUSES.filter((campus) => campus.institutionId === inst.id);
          const instDepartments = DEPARTMENTS.filter((dept) => dept.institutionId === inst.id);
          const staff = users.filter((user) => user.institutionId === inst.id);
          return (
            <div className="card card-hover" key={inst.id} style={{ padding: 20 }} data-testid={`institution-card-${inst.id}`}>
              <div className="role-card-top">
                <div className="user-cell">
                  <Avatar name={inst.name} color="#8b5cf6" size="lg" />
                  <div className="user-meta">
                    <div className="role-name">{inst.name}</div>
                    <div className="role-code">{inst.code} · {inst.typeLabel}</div>
                  </div>
                </div>
                <Badge tone="success">启用</Badge>
              </div>
              <div className="role-desc" style={{ margin: "14px 0" }}>{inst.city} · {inst.district} · {inst.address}</div>
              <div className="chip-row">
                <span className="chip"><strong>{instCampuses.length}</strong> 校区</span>
                <span className="chip"><strong>{instDepartments.length}</strong> 部门</span>
                <span className="chip"><strong>{staff.length}</strong> 员工</span>
              </div>
              <div className="role-foot" style={{ marginTop: 15 }}>
                <span className="muted">{inst.contact}</span>
                <button type="button" className="btn btn-sm" onClick={() => setSelected(inst)}>
                  <Icon name="building" size={14} /> 查看组织
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Drawer open={Boolean(selected)} title={selected?.name ?? "机构组织"} subtitle={selected ? `${selected.typeLabel} · ${selected.city} · ${selected.code}` : undefined} onClose={() => setSelected(null)}>
        {selected ? (
          <>
            <h3 className="form-section-title">校区</h3>
            <div style={{ marginTop: 8 }}>
              {selectedCampuses.map((campus) => (
                <div className="summary-line" key={campus.id}><span className="k">{campus.code}</span><span className="v">{campus.name} · {campus.district}</span></div>
              ))}
            </div>
            <div className="divider" />
            <h3 className="form-section-title">部门</h3>
            <div style={{ marginTop: 8 }}>
              {selectedDepartments.map((dept) => (
                <div className="summary-line" key={dept.id}><span className="k">{dept.code}</span><span className="v">{dept.name} · {dept.campusId ? CAMPUSES.find((campus) => campus.id === dept.campusId)?.name : "机构级"}</span></div>
              ))}
            </div>
            <div className="divider" />
            <div style={{ color: "var(--faint)", fontSize: 10.5, lineHeight: 1.6 }}>组织主数据为只读；创建用户时用于校区/部门归属校验与数据范围节点选择。</div>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
