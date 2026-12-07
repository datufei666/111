"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Avatar } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import {
  CAMPUSES,
  DEPARTMENTS,
  INSTITUTIONS,
  getCampusName,
  getDepartmentName,
  getInstitution,
  getInstitutionName,
  getPrimaryRole
} from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";
import type { Campus, Department, Institution, Persona, Role, ScopeType, User } from "@/lib/types";

export interface RoleRowState {
  roleCode: string;
  scopeType: ScopeType;
  primary: boolean;
}

export interface UserFormProps {
  mode: "create" | "edit";
  persona: Persona;
  editingUser?: User;
  institutions: Institution[];
  campuses: Campus[];
  departments: Department[];
  roles: Role[];
  onSubmit: (user: User) => void;
  onCancel?: () => void;
}

function defaultRole(roles: Role[], institutionId: string): Role | undefined {
  const available = roles.filter((role) => role.institutionId === institutionId && role.status === "active" && role.code !== "institution_admin");
  return available.find((role) => role.code === "teacher_primary") ?? available.find((role) => role.scopeType === "self") ?? available[0];
}

function scopeLabel(scopeType: ScopeType, institutionId: string, campusId: string, deptId: string): string {
  if (scopeType === "institution") return getInstitutionName(institutionId);
  if (scopeType === "campus") return campusId ? getCampusName(campusId) : "本机构";
  if (scopeType === "department") return deptId ? getDepartmentName(deptId) : "本部门";
  return "仅本人";
}

export function UserForm({ mode, persona, editingUser, institutions, campuses, departments, roles, onSubmit, onCancel }: UserFormProps) {
  const initialInstitutionId = editingUser?.institutionId ?? persona.institutionId ?? institutions[0]?.id ?? "inst-1";
  const initialRole = editingUser?.roles[0]?.roleCode ?? "";
  const fallbackRole = defaultRole(roles, initialInstitutionId);
  const [nickname, setNickname] = useState(editingUser?.nickname ?? "");
  const [realName, setRealName] = useState(editingUser?.realName ?? "");
  const [mobile, setMobile] = useState(editingUser?.mobile ?? "");
  const [email, setEmail] = useState(editingUser?.email ?? "");
  const [gender, setGender] = useState(editingUser?.gender ?? "");
  const [birthday, setBirthday] = useState(editingUser?.birthday ?? "");
  const [institutionId, setInstitutionId] = useState(initialInstitutionId);
  const [campusId, setCampusId] = useState(editingUser?.campusId ?? "");
  const [deptId, setDeptId] = useState(editingUser?.deptId ?? "");
  const [staffNo, setStaffNo] = useState(editingUser?.staffNo ?? "");
  const [remark, setRemark] = useState(editingUser?.remark ?? "");
  const [roleRows, setRoleRows] = useState<RoleRowState[]>(() => {
    if (editingUser?.roles.length) {
      return editingUser.roles.map((role) => ({ roleCode: role.roleCode, scopeType: role.scopeType, primary: role.primary }));
    }
    return [{ roleCode: initialRole || fallbackRole?.code || "", scopeType: fallbackRole?.scopeType ?? "self", primary: true }];
  });
  const [error, setError] = useState("");

  const availableRoles = useMemo(
    () => roles.filter((role) => role.institutionId === institutionId && role.status === "active" && role.code !== "institution_admin"),
    [institutionId, roles]
  );
  const campusesForInstitution = campuses.filter((campus) => campus.institutionId === institutionId);
  const departmentsForSelection = departments.filter((dept) => {
    if (dept.institutionId !== institutionId) return false;
    if (campusId) return dept.campusId === campusId;
    return dept.campusId === null;
  });
  const primaryRow = roleRows.find((row) => row.primary) ?? roleRows[0];
  const primaryRole = roles.find((role) => role.institutionId === institutionId && role.code === primaryRow?.roleCode);
  const currentScopeLabel = primaryRow ? scopeLabel(primaryRow.scopeType, institutionId, campusId, deptId) : "—";
  const orgLabel = [getInstitutionName(institutionId), campusId ? getCampusName(campusId) : "", deptId ? getDepartmentName(deptId) : ""].filter(Boolean).join(" / ");
  const permissionCount = primaryRole?.permissionCodes.length ?? 0;

  function updateRoleRow(index: number, patch: Partial<RoleRowState>) {
    setRoleRows((prev) => prev.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
  }

  function makePrimary(index: number) {
    setRoleRows((prev) => prev.map((row, rowIndex) => ({ ...row, primary: rowIndex === index })));
  }

  function handleInstitutionChange(value: string) {
    setInstitutionId(value);
    setCampusId("");
    setDeptId("");
    const fallback = defaultRole(roles, value);
    setRoleRows([{ roleCode: fallback?.code ?? "", scopeType: fallback?.scopeType ?? "self", primary: true }]);
  }

  function handleCampusChange(value: string) {
    setCampusId(value);
    setDeptId("");
  }

  function handleSubmit() {
    if (!nickname.trim()) {
      setError("请填写昵称。");
      return;
    }
    if (!mobile.trim() && !email.trim()) {
      setError("手机号与邮箱至少填写一个。");
      return;
    }
    if (!roleRows.length || !roleRows.some((row) => row.primary)) {
      setError("请恰好指定一个主岗位角色。");
      return;
    }
    setError("");
    const institution = getInstitution(institutionId);
    const resolvedRoles = roleRows.map((row) => ({
      roleCode: row.roleCode,
      scopeType: row.scopeType,
      scopeLabel: scopeLabel(row.scopeType, institutionId, campusId, deptId),
      primary: row.primary
    }));
    const user: User = {
      id: editingUser?.id ?? `u-${Date.now()}`,
      nickname: nickname.trim(),
      realName: realName.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      gender: gender as User["gender"],
      birthday,
      userType: "staff",
      institutionId,
      campusId: campusId || null,
      deptId: deptId || null,
      staffNo: staffNo.trim() || `${institution?.code ?? "STAFF"}${String(Date.now()).slice(-4)}`,
      roles: resolvedRoles,
      status: editingUser?.status ?? "active",
      membershipStatus: editingUser?.membershipStatus ?? "active",
      lastLoginAt: editingUser?.lastLoginAt ?? null,
      createdAt: editingUser?.createdAt ?? new Date().toISOString().slice(0, 19).replace("T", " "),
      avatarColor: editingUser?.avatarColor ?? "#2dd4bf",
      remark
    };
    onSubmit(user);
  }

  return (
    <div className="grid grid-form" data-testid="user-form">
      <div className="grid" style={{ gap: 16 }}>
        <div className="card">
          <div className="form-section">
            <div className="form-section-head">
              <div>
                <h2 className="form-section-title">基础信息</h2>
                <p className="form-section-sub">手机号与邮箱至少填写一个，且全局唯一</p>
              </div>
              <span className="badge badge-info">新用户立即启用</span>
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="f-nickname">昵称<span className="req">*</span></label>
                <input id="f-nickname" className="input" value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="例如：许安然" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="f-realname">真实姓名</label>
                <input id="f-realname" className="input" value={realName} onChange={(event) => setRealName(event.target.value)} placeholder="用于职员档案" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="f-mobile">手机号</label>
                <input id="f-mobile" className="input" value={mobile} onChange={(event) => setMobile(event.target.value)} placeholder="13800000000" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="f-email">邮箱</label>
                <input id="f-email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@xinghe.edu" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="f-gender">性别</label>
                <select id="f-gender" className="select" value={gender} onChange={(event) => setGender(event.target.value as User["gender"])}>
                  <option value="">未填写</option>
                  <option value="female">女</option>
                  <option value="male">男</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="f-birthday">生日</label>
                <input id="f-birthday" className="input" type="date" value={birthday} onChange={(event) => setBirthday(event.target.value)} />
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-head">
              <div>
                <h2 className="form-section-title">组织归属</h2>
                <p className="form-section-sub">机构级部门要求不选校区；校区级部门必须与员工校区一致</p>
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="f-institution">所属机构</label>
                <select
                  id="f-institution"
                  className="select"
                  value={institutionId}
                  disabled={persona.id !== "platform_admin"}
                  onChange={(event) => handleInstitutionChange(event.target.value)}
                >
                  {institutions.map((inst) => <option key={inst.id} value={inst.id}>{inst.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="f-campus">校区</label>
                <select id="f-campus" className="select" value={campusId} onChange={(event) => handleCampusChange(event.target.value)}>
                  <option value="">机构级（不选校区）</option>
                  {campusesForInstitution.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="f-dept">部门</label>
                <select id="f-dept" className="select" value={deptId} onChange={(event) => setDeptId(event.target.value)}>
                  <option value="">不指定部门</option>
                  {departmentsForSelection.map((dept) => (
                    <option key={dept.id} value={dept.id}>{dept.name}{dept.campusId ? "" : "（机构级）"}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="f-staffno">职员编号</label>
                <input id="f-staffno" className="input" value={staffNo} onChange={(event) => setStaffNo(event.target.value)} placeholder="留空自动生成" />
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-head">
              <div>
                <h2 className="form-section-title">角色与数据范围</h2>
                <p className="form-section-sub">至少一个角色，且恰好一个主岗位；权限不能超过当前身份</p>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                data-testid="add-role"
                onClick={() => setRoleRows((prev) => [...prev, { roleCode: availableRoles[0]?.code ?? "", scopeType: availableRoles[0]?.scopeType ?? "self", primary: false }])}
              >
                <Icon name="plus" size={14} /> 添加角色
              </button>
            </div>
            <div>
              {roleRows.map((row, index) => {
                const role = availableRoles.find((item) => item.code === row.roleCode);
                return (
                  <div
                    key={`${row.roleCode}-${index}`}
                    data-testid="role-row"
                    style={{ display: "grid", gridTemplateColumns: "minmax(0,1.3fr) minmax(0,0.9fr) 86px 36px", gap: 8, alignItems: "center", marginBottom: 8 }}
                  >
                    <select
                      className="select"
                      aria-label={`角色 ${index + 1}`}
                      value={row.roleCode}
                      onChange={(event) => {
                        const nextRole = availableRoles.find((item) => item.code === event.target.value);
                        updateRoleRow(index, { roleCode: event.target.value, scopeType: nextRole?.scopeType ?? "self" });
                      }}
                    >
                      {availableRoles.map((item) => <option key={item.id} value={item.code}>{item.name} · {item.scopeType}</option>)}
                    </select>
                    <select
                      className="select"
                      aria-label={`数据范围 ${index + 1}`}
                      value={row.scopeType}
                      onChange={(event) => updateRoleRow(index, { scopeType: event.target.value as ScopeType })}
                    >
                      <option value="institution">本机构</option>
                      <option value="campus">本校区</option>
                      <option value="department">本部门</option>
                      <option value="self">仅本人</option>
                    </select>
                    <label className="chip" style={{ justifyContent: "center", cursor: "pointer" }}>
                      <input type="radio" name="primary-role" checked={row.primary} onChange={() => makePrimary(index)} style={{ accentColor: "var(--accent)" }} />
                      主岗位
                    </label>
                    <button
                      type="button"
                      className="btn btn-icon btn-ghost"
                      aria-label={`移除角色 ${index + 1}`}
                      onClick={() => {
                        if (roleRows.length <= 1) {
                          setError("至少保留一个角色。");
                          return;
                        }
                        setRoleRows((prev) => prev.filter((_, rowIndex) => rowIndex !== index));
                      }}
                    >
                      <Icon name="close" size={14} />
                    </button>
                    {role ? null : <span className="field-hint">暂无可分配角色</span>}
                  </div>
                );
              })}
            </div>
            <div className="divider" />
            <div className="field">
              <label className="field-label" htmlFor="f-remark">备注</label>
              <textarea id="f-remark" className="textarea" value={remark} onChange={(event) => setRemark(event.target.value)} placeholder="可选：入职说明、岗位补充…" />
            </div>
            {error ? <div className="field-hint" role="alert" style={{ color: "var(--red)", marginTop: 10 }}>{error}</div> : null}
          </div>
        </div>

        <div className="card">
          <div className="card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <div className="role-name">{mode === "edit" ? "保存修改" : "创建用户"}</div>
              <div className="role-desc" style={{ minHeight: 0, margin: "4px 0 0" }}>提交后会写入主岗位、角色绑定和范围节点。</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={onCancel}>取消</button>
              <button type="button" className="btn btn-primary" data-testid="user-form-submit" onClick={handleSubmit}>
                <Icon name="check" size={15} /> {mode === "edit" ? "保存修改" : "创建用户"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky">
        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">{mode === "edit" ? "编辑预览" : "创建预览"}</h2>
              <p className="card-sub">提交前最后确认</p>
            </div>
            <span className="badge badge-success">即时生效</span>
          </div>
          <div className="card-body tight">
            <div className="user-cell" style={{ marginBottom: 14 }}>
              <Avatar name={nickname || "新员工"} color="#2dd4bf" size="lg" />
              <div className="user-meta">
                <div className="user-name" style={{ fontSize: 15 }}>{nickname || "新员工"}</div>
                <div className="user-sub">{orgLabel || "未选择组织"}</div>
              </div>
            </div>
            <div className="summary-line"><span className="k">主岗位</span><span className="v">{primaryRole?.name ?? "未选择"}</span></div>
            <div className="summary-line"><span className="k">数据范围</span><span className="v">{currentScopeLabel}</span></div>
            <div className="summary-line"><span className="k">权限点</span><span className="v">{permissionCount > 0 ? `${permissionCount} 项` : "0 项（业务权限预留）"}</span></div>
            <div className="summary-line"><span className="k">账号状态</span><span className="v">启用</span></div>
            <div className="divider" />
            <div style={{ color: "var(--faint)", fontSize: 10.5, lineHeight: 1.6 }}>
              角色权限必须是当前身份权限的子集；预留业务权限点不会出现在可分配列表。机构管理员不能分配 <span className="mono">institution_admin</span>。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UserFormPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { persona, users, visibleRoles, createUser, updateUser } = useMockStore();
  const editId = searchParams.get("edit");
  const editingUser = editId ? users.find((user) => user.id === editId) : undefined;
  const institutions = persona.id === "platform_admin" ? INSTITUTIONS : INSTITUTIONS.filter((inst) => inst.id === persona.institutionId);

  if (editId && !editingUser) {
    return <EmptyState title="用户不存在" description="链接中的用户 ID 在 Mock 数据中找不到。" />;
  }

  return (
    <div data-testid="user-form-page">
      <PageHeader
        title={editingUser ? "编辑机构用户" : "新建机构用户"}
        subtitle="为员工绑定机构、校区、部门、角色与数据范围；创建后立即生效。"
        actions={
          <Link className="btn btn-ghost" href="/users">
            <Icon name="arrowLeft" size={15} /> 返回列表
          </Link>
        }
      />
      <UserForm
        mode={editingUser ? "edit" : "create"}
        persona={persona}
        editingUser={editingUser}
        institutions={institutions}
        campuses={CAMPUSES}
        departments={DEPARTMENTS}
        roles={visibleRoles}
        onSubmit={(user) => {
          if (editingUser) updateUser(user);
          else createUser(user);
          router.push("/users");
        }}
        onCancel={() => router.back()}
      />
      {editingUser ? (
        <div style={{ marginTop: 12, color: "var(--faint)", fontSize: 11 }}>
          当前主岗位：{getPrimaryRole(editingUser)?.roleCode ?? "—"}
        </div>
      ) : null}
    </div>
  );
}
