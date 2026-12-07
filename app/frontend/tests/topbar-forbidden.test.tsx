import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ForbiddenView } from "@/components/ForbiddenView";
import { Topbar } from "@/components/Topbar";
import { PERSONAS } from "@/lib/mock-data";
import { renderWithStore } from "./test-utils";

function persona(id: string) {
  const found = PERSONAS.find((item) => item.id === id);
  if (!found) throw new Error(`missing persona ${id}`);
  return found;
}

describe("Topbar persona switcher", () => {
  it("opens the persona menu and switches identity", async () => {
    const user = userEvent.setup();
    const onSwitch = vi.fn();
    renderWithStore(
      <Topbar title="机构用户" breadcrumb="用户与角色" persona={persona("platform_admin")} onSwitchPersona={onSwitch} onOpenMenu={vi.fn()} />,
      { personaId: "platform_admin" }
    );
    await user.click(screen.getByTestId("persona-switcher"));
    expect(screen.getByTestId("persona-menu")).toBeInTheDocument();
    await user.click(screen.getByTestId("persona-option-institution_admin"));
    expect(onSwitch).toHaveBeenCalledWith("institution_admin");
  });
});

describe("ForbiddenView", () => {
  it("shows the missing permission and recovery links", () => {
    renderWithStore(<ForbiddenView need="platform:institution:read" from="test" />, { personaId: "institution_admin" });
    expect(screen.getByTestId("forbidden-view")).toBeInTheDocument();
    expect(screen.getByText("权限不足")).toBeInTheDocument();
    expect(screen.getByText("platform:institution:read")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /返回工作台/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /查看我的权限/ })).toBeInTheDocument();
    expect(screen.getByText(/林岚 · 机构管理员/)).toBeInTheDocument();
  });
});
