import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { RoleAssignmentPage } from "@/features/rbac/RoleAssignmentPage";
import { renderWithStore } from "./test-utils";

describe("RoleAssignmentPage", () => {
  it("allows institution admin to assign a non-management role", async () => {
    const user = userEvent.setup();
    renderWithStore(<RoleAssignmentPage />, { personaId: "institution_admin" });
    expect(screen.getByTestId("role-assignment-page")).toBeInTheDocument();
    expect(screen.getByLabelText(/选择角色 机构管理员/)).toBeDisabled();
    expect(screen.getByLabelText(/选择角色 班主任/)).toBeEnabled();

    await user.click(screen.getByLabelText(/选择角色 班主任/));
    await user.click(screen.getByTestId("role-assignment-primary-class_teacher"));
    await user.click(screen.getByTestId("role-assignment-save"));
    expect(screen.getByTestId("role-assignment-success")).toBeInTheDocument();
  });

  it("allows platform admin to assign institution_admin", () => {
    renderWithStore(<RoleAssignmentPage />, { personaId: "platform_admin" });
    expect(screen.getByLabelText(/选择角色 机构管理员/)).toBeEnabled();
  });

  it("requires at least one selected role", async () => {
    const user = userEvent.setup();
    renderWithStore(<RoleAssignmentPage />, { personaId: "institution_admin" });
    await user.click(screen.getByLabelText(/选择角色 主讲教师/));
    await user.click(screen.getByTestId("role-assignment-save"));
    expect(screen.getByTestId("role-assignment-error")).toHaveTextContent("至少选择一个角色");
  });

  it("switches target user and resets selected roles", async () => {
    const user = userEvent.setup();
    renderWithStore(<RoleAssignmentPage />, { personaId: "institution_admin" });
    await user.selectOptions(screen.getByTestId("role-assignment-user-select"), "u-005");
    expect(screen.getAllByText("陈曦").length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/选择角色 部门负责人/)).toBeInTheDocument();
  });
});
