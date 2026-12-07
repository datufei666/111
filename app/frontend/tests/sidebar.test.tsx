import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Sidebar } from "@/components/Sidebar";
import { PERSONAS } from "@/lib/mock-data";

function persona(id: string) {
  const found = PERSONAS.find((item) => item.id === id);
  if (!found) throw new Error(`missing persona ${id}`);
  return found;
}

describe("Sidebar permission-aware navigation", () => {
  it("shows institution pages and hides platform pages for institution admin", () => {
    render(<Sidebar persona={persona("institution_admin")} pathname="/users" userCount={10} />);
    expect(screen.getByRole("link", { name: /机构用户/ })).toHaveClass("active");
    expect(screen.getByRole("link", { name: /角色管理/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /权限目录/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /审计日志/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /平台用户/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /机构与校区/ })).not.toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
  });

  it("shows platform pages for platform admin", () => {
    render(<Sidebar persona={persona("platform_admin")} pathname="/" userCount={15} />);
    expect(screen.getByRole("link", { name: /平台用户/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /机构与校区/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /权限工作台/ })).toHaveClass("active");
  });

  it("shows only self-service pages for learner", () => {
    render(<Sidebar persona={persona("learner")} pathname="/" userCount={0} />);
    expect(screen.getByRole("link", { name: /权限工作台/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /我的权限/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /机构用户/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /审计日志/ })).not.toBeInTheDocument();
  });
});
