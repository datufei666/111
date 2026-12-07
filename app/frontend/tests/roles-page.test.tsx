import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { RolesPage } from "@/features/roles/RolesPage";
import { renderWithStore } from "./test-utils";

describe("RolesPage", () => {
  it("shows institution roles and their counts for institution admin", () => {
    renderWithStore(<RolesPage />, { personaId: "institution_admin" });
    expect(within(screen.getByTestId("stat-角色总数")).getByText("9")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-内置角色")).getByText("8")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-自定义角色")).getByText("1")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-绑定用户")).getByText("11")).toBeInTheDocument();
    expect(screen.getByTestId("role-row-role-inst-1-class_teacher")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /新建角色/ })).toBeInTheDocument();
  });

  it("filters roles by keyword", async () => {
    const user = userEvent.setup();
    renderWithStore(<RolesPage />, { personaId: "institution_admin" });
    await user.type(screen.getByLabelText("搜索角色"), "班主任");
    expect(screen.getByTestId("role-row-role-inst-1-class_teacher")).toBeInTheDocument();
    expect(screen.queryByTestId("role-row-role-inst-1-institution_admin")).not.toBeInTheDocument();
  });

  it("shows a read-only state for campus admin", () => {
    renderWithStore(<RolesPage />, { personaId: "campus_admin" });
    expect(screen.getByText("只读身份")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /新建角色/ })).not.toBeInTheDocument();
    expect(screen.getAllByTestId(/^role-row-/)).toHaveLength(9);
  });

  it("shows all roles for platform admin", () => {
    renderWithStore(<RolesPage />, { personaId: "platform_admin" });
    expect(within(screen.getByTestId("stat-角色总数")).getByText("27")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-内置角色")).getByText("26")).toBeInTheDocument();
  });
});
