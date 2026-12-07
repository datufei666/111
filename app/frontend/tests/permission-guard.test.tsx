import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PermissionGuard } from "@/components/PermissionGuard";
import { getMockRouter, renderWithStore } from "./test-utils";

describe("PermissionGuard", () => {
  it("renders children for an authorized persona", () => {
    renderWithStore(
      <PermissionGuard permission="user:account:read">
        <div>allowed content</div>
      </PermissionGuard>,
      { personaId: "institution_admin" }
    );
    expect(screen.getByText("allowed content")).toBeInTheDocument();
    expect(screen.queryByTestId("forbidden-view")).not.toBeInTheDocument();
  });

  it("renders 403 and redirects for an unauthorized persona", async () => {
    renderWithStore(
      <PermissionGuard permission="user:account:read">
        <div>allowed content</div>
      </PermissionGuard>,
      { personaId: "learner" }
    );
    expect(screen.getByTestId("forbidden-view")).toBeInTheDocument();
    expect(screen.queryByText("allowed content")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(getMockRouter().replace).toHaveBeenCalledWith("/forbidden?need=user%3Aaccount%3Aread");
    });
  });
});
