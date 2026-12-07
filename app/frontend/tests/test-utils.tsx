import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import type { Mock } from "vitest";
import { MockStoreProvider } from "@/lib/store";
import type { AuditLog, PersonaId, Role, User } from "@/lib/types";

interface StoreOptions {
  personaId?: PersonaId;
  users?: User[];
  roles?: Role[];
  auditLogs?: AuditLog[];
}

export function renderWithStore(ui: ReactElement, options: StoreOptions = {}) {
  return render(
    <MockStoreProvider
      initialPersonaId={options.personaId}
      initialUsers={options.users}
      initialRoles={options.roles}
      initialAuditLogs={options.auditLogs}
    >
      {ui}
    </MockStoreProvider>
  );
}

export function getMockRouter() {
  return (globalThis as unknown as { __mockRouter: { push: Mock; replace: Mock; back: Mock } }).__mockRouter;
}
