import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AuditPage } from "@/features/audit/AuditPage";
import { renderWithStore } from "./test-utils";

describe("AuditPage", () => {
  it("shows institution-scoped audit events", () => {
    renderWithStore(<AuditPage />, { personaId: "institution_admin" });
    expect(screen.getByText(/共 9 条/)).toBeInTheDocument();
    expect(screen.getAllByTestId(/^audit-row-/)).toHaveLength(9);
  });

  it("filters denied events and opens the detail drawer", async () => {
    const user = userEvent.setup();
    renderWithStore(<AuditPage />, { personaId: "institution_admin" });
    await user.selectOptions(screen.getByLabelText("结果筛选"), "denied");
    await waitFor(() => expect(screen.getByText(/共 2 条/)).toBeInTheDocument());
    expect(screen.getAllByTestId(/^audit-row-/)).toHaveLength(2);

    await user.click(screen.getAllByTestId(/^audit-row-/)[0]);
    const drawer = screen.getByTestId("drawer");
    expect(within(drawer).getByText("请求 ID")).toBeInTheDocument();
    expect(within(drawer).getByText(/DATA_SCOPE_DENIED|LAST_ADMIN_PROTECTED/)).toBeInTheDocument();
  });
});
