import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InstitutionsPage } from "@/features/institutions/InstitutionsPage";
import { renderWithStore } from "./test-utils";

describe("InstitutionsPage", () => {
  it("renders institutions and opens the organization drawer", async () => {
    const user = userEvent.setup();
    renderWithStore(<InstitutionsPage />, { personaId: "platform_admin" });
    expect(within(screen.getByTestId("stat-机构")).getByText("3")).toBeInTheDocument();
    expect(screen.getByTestId("institution-card-inst-1")).toBeInTheDocument();

    const card = screen.getByTestId("institution-card-inst-1");
    await user.click(within(card).getByRole("button", { name: /查看组织/ }));
    const drawer = screen.getByTestId("drawer");
    expect(within(drawer).getAllByText(/浦东校区/).length).toBeGreaterThan(0);
    expect(within(drawer).getAllByText(/教学部/).length).toBeGreaterThan(0);
  });

  it("shows only the institution admin's institution", () => {
    renderWithStore(<InstitutionsPage />, { personaId: "institution_admin" });
    expect(within(screen.getByTestId("stat-机构")).getByText("1")).toBeInTheDocument();
    expect(screen.getAllByTestId(/^institution-card-/)).toHaveLength(1);
  });
});
