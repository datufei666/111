import { PERMISSIONS } from "./mock-data";
import type { Persona } from "./types";

export function can(persona: Persona, permission: string): boolean {
  if (persona.permissions.includes("*")) return true;
  return persona.permissions.includes(permission);
}

export function canAny(persona: Persona, permissions: string[]): boolean {
  return permissions.some((permission) => can(persona, permission));
}

export function permissionCodesForPersona(persona: Persona): string[] {
  if (persona.permissions.includes("*")) {
    return PERMISSIONS.filter((permission) => permission.assignable).map((permission) => permission.code);
  }
  return persona.permissions.slice();
}

export function personaRoleNames(persona: Persona): string[] {
  switch (persona.id) {
    case "platform_admin":
      return ["平台管理员"];
    case "platform_operator":
      return ["平台运营"];
    case "institution_admin":
      return ["机构管理员"];
    case "campus_admin":
      return ["校区负责人"];
    case "department_manager":
      return ["部门负责人", "班主任"];
    case "learner":
      return ["学员"];
    default:
      return [];
  }
}
