"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import {
  PERSONAS,
  buildInitialRoles,
  buildInitialUsers,
  canSeeSensitive,
  cloneAuditLogs,
  computeRoleUserCounts,
  getPersona,
  visibleAudit as selectVisibleAudit,
  visibleInstitutions as selectVisibleInstitutions,
  visibleRoles as selectVisibleRoles,
  visibleUsers as selectVisibleUsers
} from "./mock-data";
import { can as canPersona } from "./permissions";
import type {
  AuditLog,
  Institution,
  Persona,
  PersonaId,
  Role,
  ToastMessage,
  User
} from "./types";

interface MockStoreValue {
  personaId: PersonaId;
  persona: Persona;
  users: User[];
  roles: Role[];
  auditLogs: AuditLog[];
  visibleUsers: User[];
  visibleRoles: Role[];
  visibleAudit: AuditLog[];
  visibleInstitutions: Institution[];
  can: (permission: string) => boolean;
  switchPersona: (id: PersonaId) => void;
  createUser: (user: User) => void;
  updateUser: (user: User) => void;
  disableMembership: (userId: string) => void;
  saveRole: (role: Role) => boolean;
  createRole: (role: Role) => boolean;
  getRoleById: (id: string) => Role | undefined;
  roleNameForUser: (user: User, roleCode: string) => string;
  canSeeSensitive: boolean;
  toasts: ToastMessage[];
  pushToast: (message: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: number) => void;
}

const MockStoreContext = createContext<MockStoreValue | null>(null);

interface MockStoreProviderProps {
  children: ReactNode;
  initialPersonaId?: PersonaId;
  initialUsers?: User[];
  initialRoles?: Role[];
  initialAuditLogs?: AuditLog[];
}

function cloneUsers(input: User[]): User[] {
  return input.map((user) => ({ ...user, roles: user.roles.map((ref) => ({ ...ref })) }));
}

function cloneRoles(input: Role[]): Role[] {
  return input.map((role) => ({ ...role, permissionCodes: role.permissionCodes.slice() }));
}

export function MockStoreProvider({
  children,
  initialPersonaId = "platform_admin",
  initialUsers,
  initialRoles,
  initialAuditLogs
}: MockStoreProviderProps) {
  const [personaId, setPersonaId] = useState<PersonaId>(initialPersonaId);
  const [users, setUsers] = useState<User[]>(() => cloneUsers(initialUsers ?? buildInitialUsers()));
  const [roles, setRoles] = useState<Role[]>(() =>
    initialRoles ? cloneRoles(initialRoles) : buildInitialRoles(initialUsers ?? buildInitialUsers())
  );
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() =>
    initialAuditLogs ? initialAuditLogs : cloneAuditLogs()
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("eduauth_persona");
      if (stored && getPersona(stored)) {
        setPersonaId(stored as PersonaId);
      }
    } catch {
      // localStorage may be unavailable in private mode
    }
  }, []);

  const persona = getPersona(personaId) ?? PERSONAS[0];
  const can = useCallback((permission: string) => canPersona(persona, permission), [persona]);

  const rolesWithCounts = useMemo(() => computeRoleUserCounts(roles, users), [roles, users]);
  const visibleUsers = useMemo(() => selectVisibleUsers(persona, users), [persona, users]);
  const visibleRoles = useMemo(() => selectVisibleRoles(persona, rolesWithCounts), [persona, rolesWithCounts]);
  const visibleAudit = useMemo(() => selectVisibleAudit(persona, auditLogs), [persona, auditLogs]);
  const visibleInstitutions = useMemo(() => selectVisibleInstitutions(persona), [persona]);

  const pushToast = useCallback((message: string, tone: ToastMessage["tone"] = "success") => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const switchPersona = useCallback((id: PersonaId) => {
    setPersonaId(id);
    try {
      window.localStorage.setItem("eduauth_persona", id);
    } catch {
      // ignore
    }
  }, []);

  const addAudit = useCallback((event: Partial<AuditLog> & Pick<AuditLog, "action" | "actionLabel" | "target" | "result">) => {
    const currentPersona = getPersona(personaId) ?? PERSONAS[0];
    const log: AuditLog = {
      id: `a-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      operator: currentPersona.name,
      operatorRole: currentPersona.title,
      institutionId: currentPersona.institutionId,
      campusId: currentPersona.campusId,
      deptId: currentPersona.deptId,
      errorCode: null,
      time: new Date().toISOString().slice(0, 19).replace("T", " "),
      requestId: `req_${Math.random().toString(16).slice(2, 10)}`,
      detail: {},
      ...event
    };
    setAuditLogs((prev) => [log, ...prev]);
  }, [personaId]);

  const createUser = useCallback((user: User) => {
    setUsers((prev) => [user, ...prev]);
    addAudit({
      action: "USER_CREATED",
      actionLabel: "创建用户",
      target: user.nickname,
      result: "success",
      institutionId: user.institutionId,
      campusId: user.campusId,
      deptId: user.deptId,
      detail: { "目标用户": `${user.nickname}（${user.id}）`, "主岗位": user.roles[0]?.roleCode ?? "—" }
    });
    pushToast("创建成功，列表已更新。");
  }, [addAudit, pushToast]);

  const updateUser = useCallback((user: User) => {
    setUsers((prev) => prev.map((item) => (item.id === user.id ? user : item)));
    addAudit({
      action: "USER_UPDATED",
      actionLabel: "更新用户",
      target: user.nickname,
      result: "success",
      institutionId: user.institutionId,
      campusId: user.campusId,
      deptId: user.deptId,
      detail: { "目标用户": `${user.nickname}（${user.id}）` }
    });
    pushToast("更新成功。");
  }, [addAudit, pushToast]);

  const disableMembership = useCallback((userId: string) => {
    setUsers((prev) => prev.map((item) => {
      if (item.id !== userId) return item;
      return { ...item, membershipStatus: "disabled" };
    }));
    const user = users.find((item) => item.id === userId);
    addAudit({
      action: "MEMBERSHIP_DISABLED",
      actionLabel: "机构任职停用",
      target: user?.nickname ?? userId,
      result: "success",
      institutionId: user?.institutionId ?? null,
      campusId: user?.campusId ?? null,
      deptId: user?.deptId ?? null,
      detail: { "目标用户": user ? `${user.nickname}（${user.id}）` : userId, "影响范围": "仅当前机构任职" }
    });
    pushToast("机构任职已停用。", "warn");
  }, [addAudit, pushToast, users]);

  const saveRole = useCallback((role: Role) => {
    const exists = roles.some((item) => item.id === role.id);
    if (!exists) return false;
    setRoles((prev) => prev.map((item) => (item.id === role.id ? role : item)));
    addAudit({
      action: "ROLE_UPDATED",
      actionLabel: "更新角色",
      target: role.name,
      result: "success",
      institutionId: role.institutionId,
      detail: { "角色": `${role.name}（${role.code}）`, "权限点": role.permissionCodes.join("、") }
    });
    pushToast("保存成功，权限变更已生效。");
    return true;
  }, [addAudit, pushToast, roles, users]);

  const createRole = useCallback((role: Role) => {
    const duplicate = roles.some((item) => item.institutionId === role.institutionId && item.code === role.code);
    if (duplicate) return false;
    setRoles((prev) => [...prev, role]);
    addAudit({
      action: "ROLE_CREATED",
      actionLabel: "创建角色",
      target: role.name,
      result: "success",
      institutionId: role.institutionId,
      detail: { "角色": `${role.name}（${role.code}）`, "数据范围": role.scopeType }
    });
    pushToast("角色创建成功。");
    return true;
  }, [addAudit, pushToast, roles]);

  const getRoleById = useCallback((id: string) => rolesWithCounts.find((role) => role.id === id), [rolesWithCounts]);

  const roleNameForUser = useCallback((user: User, roleCode: string) => {
    const role = rolesWithCounts.find((item) => item.institutionId === user.institutionId && item.code === roleCode);
    return role?.name ?? roleCode;
  }, [rolesWithCounts]);

  const value: MockStoreValue = {
    personaId,
    persona,
    users,
    roles: rolesWithCounts,
    auditLogs,
    visibleUsers,
    visibleRoles,
    visibleAudit,
    visibleInstitutions,
    can,
    switchPersona,
    createUser,
    updateUser,
    disableMembership,
    saveRole,
    createRole,
    getRoleById,
    roleNameForUser,
    canSeeSensitive: canSeeSensitive(persona),
    toasts,
    pushToast,
    dismissToast
  };

  return <MockStoreContext.Provider value={value}>{children}</MockStoreContext.Provider>;
}

export function useMockStore(): MockStoreValue {
  const value = useContext(MockStoreContext);
  if (!value) throw new Error("useMockStore must be used within MockStoreProvider");
  return value;
}
