import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MyPermissionsPage } from "@/features/me/MyPermissionsPage";
import { renderWithStore } from "./test-utils";

describe("MyPermissionsPage", () => {
  it("shows grouped permission points for platform admin", () => {
    renderWithStore(<MyPermissionsPage />, { personaId: "platform_admin" });
    expect(screen.getByTestId("my-permissions-page")).toBeInTheDocument();
    expect(screen.getByText("沈知远")).toBeInTheDocument();
    expect(screen.getByText("平台管理")).toBeInTheDocument();
    expect(screen.getByText("19 项")).toBeInTheDocument();
    expect(screen.getByText("platform:user:create")).toBeInTheDocument();
  });

  it("shows the self-service boundary for learner", () => {
    renderWithStore(<MyPermissionsPage />, { personaId: "learner" });
    expect(screen.getByText("苏晚")).toBeInTheDocument();
    expect(screen.getByText("没有管理权限点")).toBeInTheDocument();
    expect(screen.getAllByText("仅本人").length).toBeGreaterThan(0);
  });
});
