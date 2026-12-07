import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, type Mock } from "vitest";
import { RoleEditor } from "@/features/roles/RoleEditorPage";
import { PERSONAS, ROLES } from "@/lib/mock-data";
import type { Role } from "@/lib/types";

function persona(id: string) {
  const found = PERSONAS.find((item) => item.id === id);
  if (!found) throw new Error(`missing persona ${id}`);
  return found;
}

function role(id: string) {
  const found = ROLES.find((item) => item.id === id);
  if (!found) throw new Error(`missing role ${id}`);
  return found;
}

function institutionRoles() {
  return ROLES.filter((item) => item.institutionId === "inst-1");
}

function renderEditor(options: { personaId?: string; roleId?: string; onSave?: Mock<(role: Role) => boolean> } = {}) {
  const onSave = options.onSave ?? vi.fn((_role: Role) => true);
  render(
    <RoleEditor
      mode="edit"
      role={role(options.roleId ?? "role-inst-1-class_teacher")}
      persona={persona(options.personaId ?? "institution_admin")}
      institutionId="inst-1"
      roles={institutionRoles()}
      onSave={onSave}
    />
  );
  return onSave;
}

describe("RoleEditor", () => {
  it("loads existing permissions and saves a changed subset", async () => {
    const user = userEvent.setup();
    const onSave = renderEditor();
    expect(screen.getByLabelText(/查看机构用户/)).toBeChecked();
    expect(screen.getByLabelText(/查看机构角色/)).toBeChecked();

    await user.click(screen.getByLabelText(/查看机构用户/));
    await user.click(screen.getByTestId("role-editor-save"));
    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0][0];
    expect(saved.permissionCodes).not.toContain("user:account:read");
    expect(saved.permissionCodes).toContain("role:definition:read");
  });

  it("disables reserved permissions for platform admin", () => {
    renderEditor({ personaId: "platform_admin", roleId: "role-inst-1-class_teacher" });
    expect(screen.getByLabelText(/管理机构/)).toBeDisabled();
    expect(screen.getByLabelText(/查看机构用户/)).toBeEnabled();
  });

  it("protects built-in roles from editing", () => {
    renderEditor({ roleId: "role-inst-1-institution_admin" });
    expect(screen.getByText("内置角色受保护")).toBeInTheDocument();
    expect(screen.queryByTestId("role-editor-save")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/查看机构用户/)).toBeDisabled();
  });
});
