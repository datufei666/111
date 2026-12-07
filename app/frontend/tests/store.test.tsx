import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { useMockStore } from "@/lib/store";
import { USERS } from "@/lib/mock-data";
import { renderWithStore } from "./test-utils";

function StoreHarness() {
  const { personaId, users, visibleUsers, roles, createUser, disableMembership, saveRole, switchPersona } = useMockStore();
  const target = users.find((user) => user.id === "u-006");
  const classTeacher = roles.find((role) => role.id === "role-inst-1-class_teacher");
  return (
    <div>
      <div data-testid="persona-id">{personaId}</div>
      <div data-testid="user-count">{visibleUsers.length}</div>
      <div data-testid="user-status">{target?.membershipStatus ?? "missing"}</div>
      <div data-testid="role-permissions">{classTeacher?.permissionCodes.length ?? -1}</div>
      <button
        type="button"
        onClick={() => createUser({
          ...USERS.find((user) => user.id === "u-006")!,
          id: "u-999",
          nickname: "测试新用户",
          mobile: "13900000099",
          email: "test999@xinghe.edu"
        })}
      >
        create
      </button>
      <button type="button" onClick={() => disableMembership("u-006")}>disable</button>
      <button
        type="button"
        onClick={() => saveRole({
          ...classTeacher!,
          permissionCodes: ["user:account:read"]
        })}
      >
        save-role
      </button>
      <button type="button" onClick={() => switchPersona("learner")}>switch</button>
    </div>
  );
}

describe("MockStoreProvider", () => {
  it("creates users, disables membership, saves roles and switches persona", async () => {
    const user = userEvent.setup();
    renderWithStore(<StoreHarness />, { personaId: "institution_admin" });
    expect(screen.getByTestId("user-count")).toHaveTextContent("10");
    expect(screen.getByTestId("user-status")).toHaveTextContent("active");
    expect(screen.getByTestId("role-permissions")).toHaveTextContent("2");

    await user.click(screen.getByRole("button", { name: "create" }));
    expect(screen.getByTestId("user-count")).toHaveTextContent("11");

    await user.click(screen.getByRole("button", { name: "disable" }));
    expect(screen.getByTestId("user-status")).toHaveTextContent("disabled");

    await user.click(screen.getByRole("button", { name: "save-role" }));
    expect(screen.getByTestId("role-permissions")).toHaveTextContent("1");

    await user.click(screen.getByRole("button", { name: "switch" }));
    expect(screen.getByTestId("persona-id")).toHaveTextContent("learner");
    expect(window.localStorage.getItem("eduauth_persona")).toBe("learner");
  });
});
