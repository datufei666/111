import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { UserDetailView } from "@/features/users/UserDetailPage";
import { AUDIT_LOGS, PERSONAS, USERS, getRoleName } from "@/lib/mock-data";

function persona(id: string) {
  const found = PERSONAS.find((item) => item.id === id);
  if (!found) throw new Error(`missing persona ${id}`);
  return found;
}

const user = USERS.find((item) => item.id === "u-006")!;

describe("UserDetailView", () => {
  it("renders profile, employment and role information", () => {
    render(
      <UserDetailView
        user={user}
        persona={persona("institution_admin")}
        canUpdate
        canDisable
        canSeeSensitive
        roleNameForUser={(target, roleCode) => getRoleName(target, { roleCode })}
        auditLogs={AUDIT_LOGS}
        onDisable={vi.fn()}
      />
    );
    expect(screen.getByTestId("user-detail-page")).toBeInTheDocument();
    expect(screen.getByText("XH0006")).toBeInTheDocument();
    expect(screen.getAllByText("主讲教师").length).toBeGreaterThan(0);
    expect(screen.getByText("13800000006")).toBeInTheDocument();
  });

  it("confirms membership disable through the drawer", async () => {
    const userEventInstance = userEvent.setup();
    const onDisable = vi.fn();
    render(
      <UserDetailView
        user={user}
        persona={persona("institution_admin")}
        canUpdate
        canDisable
        canSeeSensitive
        roleNameForUser={(target, roleCode) => getRoleName(target, { roleCode })}
        auditLogs={AUDIT_LOGS}
        onDisable={onDisable}
      />
    );
    await userEventInstance.click(screen.getByRole("button", { name: /停用任职/ }));
    const drawer = screen.getByTestId("drawer");
    await userEventInstance.click(within(drawer).getByRole("button", { name: "确认停用" }));
    expect(onDisable).toHaveBeenCalledTimes(1);
  });
});
