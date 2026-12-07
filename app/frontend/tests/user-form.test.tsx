import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { UserForm } from "@/features/users/UserFormPage";
import { CAMPUSES, DEPARTMENTS, INSTITUTIONS, PERSONAS, ROLES } from "@/lib/mock-data";

function institutionAdmin() {
  const persona = PERSONAS.find((item) => item.id === "institution_admin");
  if (!persona) throw new Error("missing institution admin persona");
  return persona;
}

function institutionRoles() {
  return ROLES.filter((role) => role.institutionId === "inst-1");
}

function renderForm(onSubmit = vi.fn()) {
  render(
    <UserForm
      mode="create"
      persona={institutionAdmin()}
      institutions={[INSTITUTIONS[0]]}
      campuses={CAMPUSES}
      departments={DEPARTMENTS}
      roles={institutionRoles()}
      onSubmit={onSubmit}
    />
  );
  return onSubmit;
}

describe("UserForm", () => {
  it("defaults to the least-privileged teacher role and submits a valid user", async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    expect(screen.getByLabelText("角色 1")).toHaveValue("teacher_primary");
    await user.type(screen.getByLabelText(/昵称/), "许安然");
    await user.type(screen.getByLabelText(/手机号/), "13900000099");
    await user.click(screen.getByTestId("user-form-submit"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const submitted = onSubmit.mock.calls[0][0];
    expect(submitted.nickname).toBe("许安然");
    expect(submitted.institutionId).toBe("inst-1");
    expect(submitted.roles[0].roleCode).toBe("teacher_primary");
    expect(submitted.roles[0].primary).toBe(true);
  });

  it("requires a nickname", async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.click(screen.getByTestId("user-form-submit"));
    expect(screen.getByRole("alert")).toHaveTextContent("请填写昵称");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("requires at least one contact field", async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.type(screen.getByLabelText(/昵称/), "无联系方式");
    await user.click(screen.getByTestId("user-form-submit"));
    expect(screen.getByRole("alert")).toHaveTextContent("手机号与邮箱至少填写一个");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("allows adding a second role row", async () => {
    const user = userEvent.setup();
    renderForm();
    expect(screen.getAllByTestId("role-row")).toHaveLength(1);
    await user.click(screen.getByTestId("add-role"));
    expect(screen.getAllByTestId("role-row")).toHaveLength(2);
  });
});
