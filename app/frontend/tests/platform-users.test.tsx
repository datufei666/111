import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlatformUsersPage } from "@/features/platform-users/PlatformUsersPage";
import { renderWithStore } from "./test-utils";

describe("PlatformUsersPage", () => {
  it("lists platform operators and institution admins", () => {
    renderWithStore(<PlatformUsersPage />, { personaId: "platform_admin" });
    expect(within(screen.getByTestId("stat-平台账号")).getByText("5")).toBeInTheDocument();
    expect(screen.getByTestId("platform-user-row-u-001")).toBeInTheDocument();
    expect(screen.getByTestId("platform-user-row-u-003")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /创建平台用户/ })).toBeInTheDocument();
  });

  it("is read-only for platform operator", () => {
    renderWithStore(<PlatformUsersPage />, { personaId: "platform_operator" });
    expect(screen.getByText("只读身份")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /创建平台用户/ })).not.toBeInTheDocument();
    expect(screen.getAllByTestId(/^platform-user-row-/)).toHaveLength(5);
  });
});
