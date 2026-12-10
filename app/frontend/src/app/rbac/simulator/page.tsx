import { PermissionGuard } from "@/components/PermissionGuard";
import { PermissionSimulatorPage } from "@/features/rbac/PermissionSimulatorPage";

export default function Page() {
  return (
    <PermissionGuard permission="role:definition:read">
      <PermissionSimulatorPage />
    </PermissionGuard>
  );
}
