import { describe, expect, it } from "vitest";
import {
  AUDIT_LOGS,
  PERSONAS,
  ROLES,
  USERS,
  canSeeSensitive,
  computeRoleUserCounts,
  getPrimaryRole,
  getUserStatusKey,
  visibleAudit,
  visibleRoles,
  visibleUsers
} from "@/lib/mock-data";
import { can, permissionCodesForPersona } from "@/lib/permissions";

function persona(id: string) {
  const found = PERSONAS.find((item) => item.id === id);
  if (!found) throw new Error(`missing persona ${id}`);
  return found;
}

describe("permission model", () => {
  it("platform admin can call sensitive permissions and institution admin cannot call platform permissions", () => {
    expect(can(persona("platform_admin"), "platform:user:create")).toBe(true);
    expect(can(persona("institution_admin"), "user:account:create")).toBe(true);
    expect(can(persona("institution_admin"), "platform:user:create")).toBe(false);
    expect(can(persona("campus_admin"), "user:account:create")).toBe(false);
    expect(can(persona("learner"), "user:account:read")).toBe(false);
  });

  it("returns the expected effective permission counts", () => {
    expect(permissionCodesForPersona(persona("platform_admin"))).toHaveLength(19);
    expect(permissionCodesForPersona(persona("institution_admin"))).toHaveLength(12);
    expect(permissionCodesForPersona(persona("campus_admin"))).toHaveLength(4);
    expect(permissionCodesForPersona(persona("department_manager"))).toHaveLength(4);
    expect(permissionCodesForPersona(persona("learner"))).toHaveLength(0);
  });

  it("scopes institution users by institution, campus and department", () => {
    expect(visibleUsers(persona("platform_admin"), USERS)).toHaveLength(15);
    expect(visibleUsers(persona("institution_admin"), USERS)).toHaveLength(10);
    expect(visibleUsers(persona("campus_admin"), USERS)).toHaveLength(6);
    expect(visibleUsers(persona("department_manager"), USERS)).toHaveLength(2);
    expect(visibleUsers(persona("learner"), USERS)).toHaveLength(0);
  });

  it("scopes roles and audit logs by institution context", () => {
    expect(visibleRoles(persona("platform_admin"), ROLES)).toHaveLength(27);
    expect(visibleRoles(persona("institution_admin"), ROLES)).toHaveLength(9);
    expect(visibleRoles(persona("campus_admin"), ROLES)).toHaveLength(9);
    expect(visibleRoles(persona("learner"), ROLES)).toHaveLength(0);

    expect(visibleAudit(persona("platform_admin"), AUDIT_LOGS)).toHaveLength(12);
    expect(visibleAudit(persona("institution_admin"), AUDIT_LOGS)).toHaveLength(9);
    expect(visibleAudit(persona("campus_admin"), AUDIT_LOGS)).toHaveLength(6);
    expect(visibleAudit(persona("department_manager"), AUDIT_LOGS)).toHaveLength(2);
    expect(visibleAudit(persona("learner"), AUDIT_LOGS)).toHaveLength(0);
  });

  it("masks sensitive fields for read-only roles", () => {
    expect(canSeeSensitive(persona("platform_admin"))).toBe(true);
    expect(canSeeSensitive(persona("institution_admin"))).toBe(true);
    expect(canSeeSensitive(persona("campus_admin"))).toBe(false);
    expect(canSeeSensitive(persona("department_manager"))).toBe(false);
    expect(canSeeSensitive(persona("learner"))).toBe(false);
  });

  it("computes role user counts and status keys", () => {
    const roles = computeRoleUserCounts(ROLES, USERS);
    expect(roles.find((role) => role.id === "role-inst-1-class_teacher")?.userCount).toBe(2);
    expect(roles.find((role) => role.id === "role-inst-1-institution_admin")?.userCount).toBe(1);
    expect(getUserStatusKey(USERS.find((user) => user.id === "u-010")!)).toBe("membership");
    expect(getUserStatusKey(USERS.find((user) => user.id === "u-015")!)).toBe("disabled");
    expect(getPrimaryRole(USERS.find((user) => user.id === "u-005")!)?.roleCode).toBe("department_manager");
  });
});

