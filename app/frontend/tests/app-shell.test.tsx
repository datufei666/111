import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppShell } from "@/components/AppShell";
import { renderWithStore } from "./test-utils";

describe("AppShell", () => {
  it("renders navigation, topbar and page content", () => {
    renderWithStore(<AppShell><div>page content</div></AppShell>, { personaId: "institution_admin" });
    expect(screen.getByTestId("app-shell")).toBeInTheDocument();
    expect(screen.getByTestId("sidebar")).toBeInTheDocument();
    expect(screen.getByText("page content")).toBeInTheDocument();
    expect(screen.getByText(/机构管理员/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /平台用户/ })).not.toBeInTheDocument();
  });

  it("toggles the mobile navigation button", async () => {
    const user = userEvent.setup();
    renderWithStore(<AppShell><div>page content</div></AppShell>, { personaId: "platform_admin" });
    const sidebar = screen.getByTestId("sidebar");
    expect(sidebar).not.toHaveClass("open");
    await user.click(screen.getByRole("button", { name: "打开导航" }));
    expect(sidebar).toHaveClass("open");
  });
});
