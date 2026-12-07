import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { renderWithStore } from "./test-utils";

describe("DashboardPage", () => {
  it("shows platform-wide metrics and audit access for platform admin", () => {
    renderWithStore(<DashboardPage />, { personaId: "platform_admin" });
    expect(within(screen.getByTestId("stat-用户可见范围")).getByText("15")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-启用角色")).getByText("27")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-可分配权限")).getByText("19")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-拒绝事件")).getByText("3")).toBeInTheDocument();
    expect(screen.queryByText("无审计权限")).not.toBeInTheDocument();
    expect(screen.getByText("最近审计动态")).toBeInTheDocument();
  });

  it("hides audit data and scopes metrics for campus admin", () => {
    renderWithStore(<DashboardPage />, { personaId: "campus_admin" });
    expect(within(screen.getByTestId("stat-用户可见范围")).getByText("6")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-启用角色")).getByText("9")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-可分配权限")).getByText("4")).toBeInTheDocument();
    expect(within(screen.getByTestId("stat-拒绝事件")).getByText("0")).toBeInTheDocument();
    expect(screen.getByText("无审计权限")).toBeInTheDocument();
    expect(screen.getByText("当前身份没有审计查看权限。")).toBeInTheDocument();
  });
});
