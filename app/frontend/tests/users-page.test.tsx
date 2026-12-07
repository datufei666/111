import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { UsersPage } from "@/features/users/UsersPage";
import { renderWithStore } from "./test-utils";

describe("UsersPage", () => {
  it("renders institution-scoped users with pagination", () => {
    renderWithStore(<UsersPage />, { personaId: "institution_admin" });
    expect(screen.getByText(/共 10 条/)).toBeInTheDocument();
    expect(screen.getAllByTestId(/^user-row-/)).toHaveLength(8);
    expect(screen.getByText("许安然")).toBeInTheDocument();
    expect(screen.getByText("林岚")).toBeInTheDocument();
  });

  it("filters users by keyword", async () => {
    const user = userEvent.setup();
    renderWithStore(<UsersPage />, { personaId: "institution_admin" });
    await user.type(screen.getByLabelText("搜索用户"), "许安然");
    await waitFor(() => expect(screen.getByText(/共 1 条/)).toBeInTheDocument());
    expect(screen.getAllByTestId(/^user-row-/)).toHaveLength(1);
    expect(screen.getByTestId("user-row-u-006")).toBeInTheDocument();
  });

  it("limits campus admin to campus users and masks sensitive fields", () => {
    renderWithStore(<UsersPage />, { personaId: "campus_admin" });
    expect(screen.getByText(/共 6 条/)).toBeInTheDocument();
    expect(screen.getByText("只读身份")).toBeInTheDocument();
    expect(screen.queryByText("新建用户")).not.toBeInTheDocument();
    expect(screen.getByText(/138\*\*\*\*0004/)).toBeInTheDocument();
  });

  it("disables a user membership through the confirmation drawer", async () => {
    const user = userEvent.setup();
    renderWithStore(<UsersPage />, { personaId: "institution_admin" });
    const row = screen.getByTestId("user-row-u-006");
    await user.click(within(row).getByRole("button", { name: /停用/ }));
    const drawer = screen.getByTestId("drawer");
    expect(within(drawer).getByText("停用机构任职")).toBeInTheDocument();
    await user.click(within(drawer).getByRole("button", { name: "确认停用" }));
    await waitFor(() => {
      expect(within(screen.getByTestId("user-row-u-006")).getByText("任职停用")).toBeInTheDocument();
    });
  });
});
