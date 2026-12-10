import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Sidebar } from "@/components/Sidebar";
import { PERSONAS } from "@/lib/mock-data";

function persona(id: string) {
  const found = PERSONAS.find((item) => item.id === id);
  if (!found) throw new Error(`missing persona ${id}`);
  return found;
}

describe("RBAC navigation", () => {
  it("shows matrix, simulator and assignment for institution admin", () => {
    render(<Sidebar persona={persona("institution_admin")} pathname="/rbac/matrix" userCount={10} />);
    expect(screen.getByRole("link", { name: /权限矩阵/ })).toHaveClass("active");
    expect(screen.getByRole("link", { name: /权限模拟器/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /角色分配/ })).toBeInTheDocument();
  });

  it("hides role assignment from campus admin", () => {
    render(<Sidebar persona={persona("campus_admin")} pathname="/users" userCount={6} />);
    expect(screen.getByRole("link", { name: /权限矩阵/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /权限模拟器/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /角色分配/ })).not.toBeInTheDocument();
  });

  it("hides all RBAC items from learner", () => {
    render(<Sidebar persona={persona("learner")} pathname="/" userCount={0} />);
    expect(screen.queryByRole("link", { name: /权限矩阵/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /权限模拟器/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /角色分配/ })).not.toBeInTheDocument();
  });
});
