import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PermissionSimulatorPage } from "@/features/rbac/PermissionSimulatorPage";
import { renderWithStore } from "./test-utils";

describe("PermissionSimulatorPage", () => {
  it("shows institution admin effective permissions and allows a granted permission", async () => {
    const user = userEvent.setup();
    renderWithStore(<PermissionSimulatorPage />, { personaId: "institution_admin" });
    expect(within(screen.getByTestId("stat-有效权限")).getByText("12")).toBeInTheDocument();
    expect(screen.getByTestId("simulator-result")).toHaveTextContent("允许");
    expect(screen.getByTestId("simulator-result")).toHaveTextContent("机构管理员");

    await user.selectOptions(screen.getByLabelText("模拟用户"), "u-006");
    expect(within(screen.getByTestId("stat-有效权限")).getByText("0")).toBeInTheDocument();
    expect(screen.getByTestId("simulator-result")).toHaveTextContent("拒绝");
  });

  it("simulates a teacher being denied user creation", async () => {
    const user = userEvent.setup();
    renderWithStore(<PermissionSimulatorPage />, { personaId: "institution_admin" });
    await user.selectOptions(screen.getByLabelText("模拟用户"), "u-006");
    await user.selectOptions(screen.getByLabelText("模拟接口"), "POST /api/v1/institutions/{institution_id}/users");
    expect(screen.getByTestId("simulator-operation-result")).toHaveTextContent("DENY");
  });

  it("lets platform admin simulate a learner with no management permissions", async () => {
    const user = userEvent.setup();
    renderWithStore(<PermissionSimulatorPage />, { personaId: "platform_admin" });
    expect(within(screen.getByTestId("stat-有效权限")).getByText("19")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("模拟用户"), "u-014");
    expect(within(screen.getByTestId("stat-有效权限")).getByText("0")).toBeInTheDocument();
    expect(screen.getByTestId("simulator-result")).toHaveTextContent("拒绝");
    await user.selectOptions(screen.getByLabelText("模拟接口"), "GET /api/v1/platform/users");
    expect(screen.getByTestId("simulator-operation-result")).toHaveTextContent("DENY");
  });

  it("shows the granting role for an allowed platform permission", async () => {
    const user = userEvent.setup();
    renderWithStore(<PermissionSimulatorPage />, { personaId: "platform_admin" });
    await user.selectOptions(screen.getByLabelText("模拟权限点"), "platform:user:create");
    expect(screen.getByTestId("simulator-result")).toHaveTextContent("允许");
    expect(screen.getByTestId("simulator-result")).toHaveTextContent("平台管理员");
  });
});
