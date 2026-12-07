"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { PERMISSIONS, getInstitutionName } from "@/lib/mock-data";
import { can, permissionCodesForPersona } from "@/lib/permissions";
import { useMockStore } from "@/lib/store";
import type { Permission, Persona, Role, ScopeType } from "@/lib/types";

export interface RoleEditorProps {
  mode: "new" | "edit";
  role?: Role;
  persona: Persona;
  institutionId: string;
  roles: Role[];
  onSave: (role: Role) => boolean;
  onCancel?: () => void;
}

export function RoleEditor({ mode, role, persona, institutionId, roles, onSave, onCancel }: RoleEditorProps) {
  const readOnly = Boolean(role?.builtIn) || !can(persona, "role:definition:manage");
  const myCodes = useMemo(() => permissionCodesForPersona(persona), [persona]);
  const [name, setName] = useState(role?.name ?? "");
  const [code, setCode] = useState(role?.code ?? "");
  const [category, setCategory] = useState<Role["category"]>(role?.category ?? "academic");
  const [scopeType, setScopeType] = useState<ScopeType>(role?.scopeType ?? "campus");
  const [description, setDescription] = useState(role?.description ?? "");
  const [selectedCodes, setSelectedCodes] = useState<string[]>(role?.permissionCodes ?? []);
  const [error, setError] = useState("");

  const visiblePermissions = useMemo(
    () => PERMISSIONS.filter((permission) => persona.id === "platform_admin" ? true : permission.assignable && myCodes.includes(permission.code)),
    [myCodes, persona.id]
  );
  const domains = useMemo(() => Array.from(new Set(visiblePermissions.map((permission) => permission.domain))), [visiblePermissions]);

  function isEnabled(permission: Permission): boolean {
    if (readOnly) return false;
    if (!permission.assignable) return false;
    if (persona.id === "platform_admin") return true;
    return myCodes.includes(permission.code);
  }

  function toggleCode(permissionCode: string, checked: boolean) {
    setSelectedCodes((prev) => checked ? [...prev, permissionCode] : prev.filter((item) => item !== permissionCode));
  }

  function toggleGroup(domain: string, checked: boolean) {
    const codes = visiblePermissions.filter((permission) => permission.domain === domain && isEnabled(permission)).map((permission) => permission.code);
    setSelectedCodes((prev) => {
      const without = prev.filter((item) => !codes.includes(item));
      return checked ? [...without, ...codes] : without;
    });
  }

  function handleSave() {
    if (readOnly) return;
    if (!name.trim()) {
      setError("请填写角色名称。");
      return;
    }
    if (!code.trim()) {
      setError("请填写角色编码。");
      return;
    }
    if (!selectedCodes.length) {
      setError("自定义角色至少需要一个权限点。");
      return;
    }
    const duplicate = roles.some((item) => item.institutionId === institutionId && item.code === code.trim() && item.id !== role?.id);
    if (duplicate) {
      setError("该机构下角色编码已存在。");
      return;
    }
    const saved: Role = {
      id: role?.id ?? `role-${institutionId}-${code.trim()}`,
      institutionId,
      code: code.trim(),
      name: name.trim(),
      category,
      scopeType,
      builtIn: role?.builtIn ?? false,
      status: role?.status ?? "active",
      permissionCodes: selectedCodes,
      description: description.trim(),
      userCount: role?.userCount ?? 0
    };
    const ok = onSave(saved);
    if (!ok) {
      setError("保存失败：角色编码冲突或角色不存在。");
      return;
    }
    setError("");
  }

  return (
    <div data-testid="role-editor">
      <PageHeader
        title={mode === "new" ? "新建机构角色" : readOnly ? "查看角色" : "编辑角色"}
        subtitle={mode === "new" ? `为 ${getInstitutionName(institutionId)} 创建自定义角色。` : role?.description ?? "组合权限点与数据范围。"}
        actions={
          <>
            <Link className="btn btn-ghost" href="/roles">
              <Icon name="arrowLeft" size={15} /> 返回角色列表
            </Link>
            {readOnly ? <Badge tone="warning">只读 / 内置保护</Badge> : (
              <button type="button" className="btn btn-primary" data-testid="role-editor-save" onClick={handleSave}>
                <Icon name="check" size={15} /> 保存角色
              </button>
            )}
          </>
        }
      />

      {readOnly && role?.builtIn ? (
        <div className="card" style={{ marginBottom: 16, borderColor: "rgba(245,158,11,.28)", background: "rgba(245,158,11,.06)" }}>
          <div className="card-body" style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span className="stat-icon amber"><Icon name="lock" /></span>
            <div>
              <div className="role-name">内置角色受保护</div>
              <div className="role-desc" style={{ minHeight: 0, margin: "4px 0 0" }}>内置角色不可删除、不可停用、不可修改权限点。此处仅用于查看角色边界。</div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid grid-form">
        <div className="card">
          <div className="form-section">
            <div className="form-section-head">
              <div><h2 className="form-section-title">角色定义</h2><p className="form-section-sub">角色编码创建后不可修改</p></div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="r-name">角色名称<span className="req">*</span></label>
                <input id="r-name" className="input" value={name} disabled={readOnly} onChange={(event) => setName(event.target.value)} placeholder="例如：班主任" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="r-code">角色编码<span className="req">*</span></label>
                <input id="r-code" className="input mono" value={code} disabled={readOnly || mode === "edit"} onChange={(event) => setCode(event.target.value)} placeholder="class_teacher" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="r-category">角色类别</label>
                <select id="r-category" className="select" value={category} disabled={readOnly} onChange={(event) => setCategory(event.target.value as Role["category"])}>
                  <option value="management">management</option>
                  <option value="teacher">teacher</option>
                  <option value="academic">academic</option>
                  <option value="sales">sales</option>
                  <option value="operations">operations</option>
                  <option value="service">service</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="r-scope">数据范围</label>
                <select id="r-scope" className="select" value={scopeType} disabled={readOnly} onChange={(event) => setScopeType(event.target.value as ScopeType)}>
                  <option value="institution">本机构</option>
                  <option value="campus">本校区</option>
                  <option value="department">本部门</option>
                  <option value="self">仅本人</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">所属机构</label>
                <input className="input" value={getInstitutionName(institutionId)} disabled />
              </div>
              <div className="field">
                <label className="field-label">角色类型</label>
                <input className="input" value={role?.builtIn ? "内置角色" : "自定义角色"} disabled />
              </div>
              <div className="field span-2">
                <label className="field-label" htmlFor="r-desc">角色说明</label>
                <textarea id="r-desc" className="textarea" value={description} disabled={readOnly} onChange={(event) => setDescription(event.target.value)} placeholder="描述这个角色负责什么、边界在哪里。" />
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-head">
              <div><h2 className="form-section-title">权限点</h2><p className="form-section-sub">只能选择当前身份拥有的权限；预留能力禁用</p></div>
              <span className="chip"><strong data-testid="selected-count">{selectedCodes.length}</strong> 已选</span>
            </div>
            {domains.map((domain) => {
              const items = visiblePermissions.filter((permission) => permission.domain === domain);
              const enabledItems = items.filter(isEnabled);
              const checkedCount = enabledItems.filter((permission) => selectedCodes.includes(permission.code)).length;
              return (
                <div className="permission-group" key={domain} data-testid={`permission-group-${domain}`}>
                  <div className="permission-group-head">
                    <div>
                      <div className="permission-group-title">{domain}</div>
                      <div className="permission-group-meta">{items.length} 个权限点 · 已选 {checkedCount}</div>
                    </div>
                    <label className="chip" style={{ cursor: readOnly ? "not-allowed" : "pointer" }}>
                      <input
                        type="checkbox"
                        aria-label={`全选 ${domain}`}
                        checked={enabledItems.length > 0 && checkedCount === enabledItems.length}
                        disabled={readOnly || enabledItems.length === 0}
                        onChange={(event) => toggleGroup(domain, event.target.checked)}
                        style={{ accentColor: "var(--accent)" }}
                      />
                      全选
                    </label>
                  </div>
                  <div className="permission-list">
                    {items.map((permission) => {
                      const enabled = isEnabled(permission);
                      return (
                        <label className={`permission-item ${enabled ? "" : "disabled"}`} key={permission.code}>
                          <input
                            type="checkbox"
                            aria-label={permission.name}
                            checked={selectedCodes.includes(permission.code)}
                            disabled={!enabled}
                            onChange={(event) => toggleCode(permission.code, event.target.checked)}
                          />
                          <span className="check" />
                          <span className="permission-meta">
                            <span className="permission-name">
                              {permission.name}
                              {!permission.assignable ? <span className="permission-reserved">预留</span> : null}
                              {permission.risk === "sensitive" ? <Badge tone="warning">敏感</Badge> : null}
                            </span>
                            <span className="permission-desc">{permission.description}</span>
                            <span className="permission-code">{permission.code}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {error ? <div className="field-hint" role="alert" style={{ color: "var(--red)", marginTop: 10 }}>{error}</div> : null}
          </div>
        </div>

        <div className="sticky">
          <div className="card">
            <div className="card-head"><div><h2 className="card-title">角色摘要</h2><p className="card-sub">保存后立即影响绑定用户</p></div></div>
            <div className="card-body tight">
              <div className="summary-big"><strong>{selectedCodes.length}</strong><span>个权限点</span></div>
              <div className="summary-line"><span className="k">角色</span><span className="v">{name || "未命名"}</span></div>
              <div className="summary-line"><span className="k">数据范围</span><span className="v">{scopeType === "institution" ? "本机构" : scopeType === "campus" ? "本校区" : scopeType === "department" ? "本部门" : "仅本人"}</span></div>
              <div className="summary-line"><span className="k">类型</span><span className="v">{role?.builtIn ? "内置" : "自定义"}</span></div>
              <div className="divider" />
              <div style={{ color: "var(--faint)", fontSize: 10.5, lineHeight: 1.6 }}>保存会失效所有绑定用户的权限缓存。若角色仍被用户引用，不能删除，只能停用。</div>
              {readOnly ? <div style={{ marginTop: 14 }}><Badge tone="warning">当前身份只读</Badge></div> : (
                <button type="button" className="btn btn-primary" style={{ width: "100%", marginTop: 14 }} onClick={handleSave}>
                  <Icon name="check" size={15} /> 保存角色
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RoleEditorPage({ mode, roleId }: { mode: "new" | "edit"; roleId?: string }) {
  const router = useRouter();
  const { persona, roles, getRoleById, saveRole, createRole } = useMockStore();
  const role = roleId ? getRoleById(roleId) : undefined;

  if (mode === "edit" && !role) {
    return <EmptyState title="角色不存在" description="链接中的角色 ID 找不到。" action={<Link className="btn btn-primary" href="/roles">返回角色列表</Link>} />;
  }
  const institutionId = role?.institutionId ?? persona.institutionId ?? "inst-1";

  return (
    <RoleEditor
      mode={mode}
      role={role}
      persona={persona}
      institutionId={institutionId}
      roles={roles}
      onSave={(saved) => {
        const ok = mode === "new" ? createRole(saved) : saveRole(saved);
        if (ok) router.push("/roles");
        return ok;
      }}
      onCancel={() => router.back()}
    />
  );
}
