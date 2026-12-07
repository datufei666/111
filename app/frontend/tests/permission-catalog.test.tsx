import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PermissionCatalogPage } from "@/features/permissions/PermissionCatalogPage";
import { renderWithStore } from "./test-utils";

describe("PermissionCatalogPage", () => {
  it("shows the full catalog for platform admin", () => {
    renderWithStore(<PermissionCatalogPage />, { personaId: "platform_admin" });
    expect(within(screen.getByTestId("stat-目录权限点")).getByText("31")).toBeInTheDocument();
    expect(screen.getByTestId("permission-row-platform:institution:manage")).toBeInTheDocument();
    expect(screen.getAllByTestId(/^permission-row-/)).toHaveLength(31);
  });

  it("crops the catalog to assignable permissions for institution admin", () => {
    renderWithStore(<PermissionCatalogPage />, { personaId: "institution_admin" });
    expect(within(screen.getByTestId("stat-目录权限点")).getByText("12")).toBeInTheDocument();
    expect(screen.getByTestId("permission-row-user:account:create")).toBeInTheDocument();
    expect(screen.queryByTestId("permission-row-platform:institution:manage")).not.toBeInTheDocument();
  });

  it("filters by search and reserved state", async () => {
    const user = userEvent.setup();
    renderWithStore(<PermissionCatalogPage />, { personaId: "platform_admin" });
    await user.type(screen.getByLabelText("搜索权限"), "user:account");
    expect(screen.getAllByTestId(/^permission-row-/)).toHaveLength(4);
    await user.clear(screen.getByLabelText("搜索权限"));
    await user.click(screen.getByRole("button", { name: "预留" }));
    expect(screen.queryByTestId("permission-row-user:account:create")).not.toBeInTheDocument();
    expect(screen.getByTestId("permission-row-platform:institution:manage")).toBeInTheDocument();
  });
});
