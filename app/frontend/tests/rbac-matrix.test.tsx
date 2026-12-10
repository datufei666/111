import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PermissionMatrixPage } from "@/features/rbac/PermissionMatrixPage";
import { renderWithStore } from "./test-utils";

describe("PermissionMatrixPage", () => {
  it("renders the default role comparison for institution admin", () => {
    renderWithStore(<PermissionMatrixPage />, { personaId: "institution_admin" });
    expect(screen.getByTestId("permission-matrix-page")).toBeInTheDocument();
    expect(screen.getByTestId("matrix-role-toggle-institution_admin")).toBeChecked();
    expect(screen.getByTestId("matrix-role-toggle-campus_admin")).toBeChecked();
    expect(screen.getByTestId("matrix-role-toggle-department_manager")).toBeChecked();
    expect(screen.getByTestId("matrix-role-toggle-teacher_primary")).not.toBeChecked();
    expect(screen.getByTestId("matrix-cell-institution_admin-user:account:create")).toHaveTextContent("✓");
    expect(screen.getByTestId("matrix-cell-campus_admin-user:account:create")).toHaveTextContent("—");
  });

  it("marks reserved permissions as non-assignable", () => {
    renderWithStore(<PermissionMatrixPage />, { personaId: "institution_admin" });
    expect(screen.getByTestId("matrix-cell-institution_admin-platform:institution:manage")).toHaveTextContent("预留");
  });

  it("filters permission rows by keyword and domain", async () => {
    const user = userEvent.setup();
    renderWithStore(<PermissionMatrixPage />, { personaId: "institution_admin" });
    await user.type(screen.getByLabelText("搜索权限点"), "user:account");
    expect(screen.getAllByTestId(/^matrix-row-/)).toHaveLength(4);
    expect(screen.queryByTestId("matrix-row-platform:user:read")).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText("搜索权限点"));
    await user.selectOptions(screen.getByLabelText("选择权限领域"), "审计");
    expect(screen.getByTestId("matrix-row-audit:log:read")).toBeInTheDocument();
  });

  it("adds a role to the comparison and caps at four roles", async () => {
    const user = userEvent.setup();
    renderWithStore(<PermissionMatrixPage />, { personaId: "institution_admin" });
    await user.click(screen.getByTestId("matrix-role-toggle-class_teacher"));
    expect(screen.getByTestId("matrix-cell-class_teacher-user:account:read")).toHaveTextContent("✓");
    expect(screen.getByTestId("matrix-role-toggle-teacher_primary")).toBeDisabled();
  });
});
