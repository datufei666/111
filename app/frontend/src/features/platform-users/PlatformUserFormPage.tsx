"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/Badge";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { INSTITUTIONS, PLATFORM_ROLES, getInstitution, getInstitutionName } from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";
import type { Institution, Persona, Role, User } from "@/lib/types";

interface PlatformUserFormProps {
  persona: Persona;
  institutions: Institution[];
  platformRoles: Role[];
  onSubmit: (user: User) => void;
  onCancel?: () => void;
}

export function PlatformUserForm({ persona, institutions, platformRoles, onSubmit, onCancel }: PlatformUserFormProps) {
  const [userType, setUserType] = useState<"platform_operator" | "institution_admin">("platform_operator");
  const [nickname, setNickname] = useState("");
  const [realName, setRealName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<User["gender"]>("");
  const [birthday, setBirthday] = useState("");
  const [platformRoleCode, setPlatformRoleCode] = useState("platform_operator");
  const [institutionId, setInstitutionId] = useState(institutions[0]?.id ?? "inst-1");
  const [error, setError] = useState("");

  const isAdmin = userType === "institution_admin";
  const scope = isAdmin ? getInstitutionName(institutionId) : "平台全部";
  const roleText = isAdmin ? "机构管理员" : platformRoles.find((role) => role.code === platformRoleCode)?.name ?? "平台运营";

  function handleSubmit() {
    if (!nickname.trim()) {
      setError("请填写昵称。");
      return;
    }
    if (!mobile.trim() && !email.trim()) {
      setError("手机号与邮箱至少填写一个。");
      return;
    }
    setError("");
    const institution = getInstitution(institutionId);
    const roleCode = isAdmin ? "institution_admin" : platformRoleCode;
    const user: User = {
      id: `u-${Date.now()}`,
      nickname: nickname.trim(),
      realName: realName.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      gender,
      birthday,
      userType: isAdmin ? "staff" : "platform",
      institutionId: isAdmin ? institutionId : null,
      campusId: null,
      deptId: null,
      staffNo: isAdmin ? `${institution?.code ?? "ADMIN"}0001` : null,
      roles: [{
        roleCode,
        scopeType: isAdmin ? "institution" : "platform",
        scopeLabel: isAdmin ? getInstitutionName(institutionId) : "平台全部",
        primary: true
      }],
      status: "active",
      membershipStatus: "active",
      lastLoginAt: null,
      createdAt: new Date().toISOString().slice(0, 19).replace("T", " "),
      avatarColor: "#38bdf8"
    };
    onSubmit(user);
  }

  return (
    <div className="grid grid-form" data-testid="platform-user-form">
      <div className="grid" style={{ gap: 16 }}>
        <div className="card">
          <div className="form-section">
            <div className="form-section-head">
              <div><h2 className="form-section-title">账号类型</h2><p className="form-section-sub">平台运营不创建职员档案；机构管理员会绑定目标机构</p></div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="p-user-type">用户类型</label>
                <select id="p-user-type" className="select" value={userType} onChange={(event) => setUserType(event.target.value as typeof userType)}>
                  <option value="platform_operator">平台运营</option>
                  <option value="institution_admin">机构管理员</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="p-platform-role">平台角色</label>
                <select id="p-platform-role" className="select" value={platformRoleCode} disabled={isAdmin} onChange={(event) => setPlatformRoleCode(event.target.value)}>
                  {platformRoles.map((role) => <option key={role.id} value={role.code}>{role.name}</option>)}
                </select>
              </div>
              {isAdmin ? (
                <div className="field span-2">
                  <label className="field-label" htmlFor="p-institution">目标机构</label>
                  <select id="p-institution" className="select" value={institutionId} onChange={(event) => setInstitutionId(event.target.value)}>
                    {institutions.map((inst) => <option key={inst.id} value={inst.id}>{inst.name}</option>)}
                  </select>
                </div>
              ) : null}
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-head">
              <div><h2 className="form-section-title">基础信息</h2><p className="form-section-sub">手机号与邮箱至少一个，全局唯一</p></div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="p-nickname">昵称<span className="req">*</span></label>
                <input id="p-nickname" className="input" value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="例如：顾清和" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="p-realname">真实姓名</label>
                <input id="p-realname" className="input" value={realName} onChange={(event) => setRealName(event.target.value)} placeholder="用于账号档案" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="p-mobile">手机号</label>
                <input id="p-mobile" className="input" value={mobile} onChange={(event) => setMobile(event.target.value)} placeholder="13800000000" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="p-email">邮箱</label>
                <input id="p-email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@edu.example" />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="p-gender">性别</label>
                <select id="p-gender" className="select" value={gender} onChange={(event) => setGender(event.target.value as User["gender"])}>
                  <option value="">未填写</option>
                  <option value="female">女</option>
                  <option value="male">男</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="p-birthday">生日</label>
                <input id="p-birthday" className="input" type="date" value={birthday} onChange={(event) => setBirthday(event.target.value)} />
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-head">
              <div><h2 className="form-section-title">安全边界</h2><p className="form-section-sub">平台角色只能由平台管理员分配</p></div>
            </div>
            <div className="chip-row">
              <span className="chip">平台管理员 → <strong>全部 V2 权限</strong></span>
              <span className="chip">平台运营 → <strong>只读</strong></span>
              <span className="chip">机构管理员 → <strong>仅目标机构</strong></span>
            </div>
            {error ? <div className="field-hint" role="alert" style={{ color: "var(--red)", marginTop: 10 }}>{error}</div> : null}
          </div>
        </div>

        <div className="card">
          <div className="card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <div className="role-name">创建账号</div>
              <div className="role-desc" style={{ minHeight: 0, margin: "4px 0 0" }}>提交后立即生效，并写入审计。</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={onCancel}>取消</button>
              <button type="button" className="btn btn-primary" data-testid="platform-user-submit" onClick={handleSubmit}>
                <Icon name="check" size={15} /> 创建
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky">
        <div className="card">
          <div className="card-head"><div><h2 className="card-title">账号预览</h2><p className="card-sub">提交前确认</p></div><span className="badge badge-success">即时生效</span></div>
          <div className="card-body tight">
            <div className="user-cell" style={{ marginBottom: 14 }}>
              <Avatar name={nickname || "新账号"} color="#38bdf8" size="lg" />
              <div className="user-meta">
                <div className="user-name" style={{ fontSize: 15 }}>{nickname || "新账号"}</div>
                <div className="user-sub">{scope}</div>
              </div>
            </div>
            <div className="summary-line"><span className="k">类型</span><span className="v">{isAdmin ? "机构管理员" : "平台运营"}</span></div>
            <div className="summary-line"><span className="k">角色</span><span className="v">{roleText}</span></div>
            <div className="summary-line"><span className="k">数据范围</span><span className="v">{scope}</span></div>
            <div className="divider" />
            <div style={{ color: "var(--faint)", fontSize: 10.5, lineHeight: 1.6 }}>最后一个平台管理员不能被停用或撤角；机构管理员不能创建新的机构管理员。</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PlatformUserFormPage() {
  const router = useRouter();
  const { persona, createUser } = useMockStore();
  return (
    <div data-testid="platform-user-form-page">
      <PageHeader
        title="创建平台用户"
        subtitle="平台运营只读为主；机构管理员任命只能由平台管理员执行。"
        actions={<Link className="btn btn-ghost" href="/platform-users"><Icon name="arrowLeft" size={15} />返回平台用户</Link>}
      />
      <PlatformUserForm
        persona={persona}
        institutions={INSTITUTIONS}
        platformRoles={PLATFORM_ROLES}
        onSubmit={(user) => {
          createUser(user);
          router.push("/platform-users");
        }}
        onCancel={() => router.back()}
      />
    </div>
  );
}
