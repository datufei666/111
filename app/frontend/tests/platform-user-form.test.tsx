import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PlatformUserForm } from "@/features/platform-users/PlatformUserFormPage";
import { INSTITUTIONS, PERSONAS, PLATFORM_ROLES } from "@/lib/mock-data";

function persona(id: string) {
  const found = PERSONAS.find((item) => item.id === id);
  if (!found) throw new Error(`missing persona ${id}`);
  return found;
}

function renderForm() {
  const onSubmit = vi.fn();
  render(
    <PlatformUserForm
      persona={persona("platform_admin")}
      institutions={INSTITUTIONS}
      platformRoles={PLATFORM_ROLES}
      onSubmit={onSubmit}
    />
  );
  return onSubmit;
}

describe("PlatformUserForm", () => {
  it("creates a platform operator by default", async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    expect(screen.getByLabelText("平台角色")).toHaveValue("platform_operator");
    await user.type(screen.getByLabelText(/昵称/), "顾清和");
    await user.type(screen.getByLabelText(/手机号/), "13900000088");
    await user.click(screen.getByTestId("platform-user-submit"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const submitted = onSubmit.mock.calls[0][0];
    expect(submitted.userType).toBe("platform");
    expect(submitted.roles[0].roleCode).toBe("platform_operator");
  });

  it("switches to institution admin and validates required fields", async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.selectOptions(screen.getByLabelText("用户类型"), "institution_admin");
    expect(screen.getByLabelText("目标机构")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/昵称/), "林岚");
    await user.type(screen.getByLabelText(/邮箱/), "linlan@xinghe.edu");
    await user.click(screen.getByTestId("platform-user-submit"));
    const submitted = onSubmit.mock.calls[0][0];
    expect(submitted.userType).toBe("staff");
    expect(submitted.roles[0].roleCode).toBe("institution_admin");
    expect(submitted.institutionId).toBe("inst-1");
  });

  it("requires a nickname", async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.click(screen.getByTestId("platform-user-submit"));
    expect(screen.getByRole("alert")).toHaveTextContent("请填写昵称");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
