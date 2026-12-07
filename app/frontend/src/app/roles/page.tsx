import { PermissionGuard } from "@/components/PermissionGuard";
import { RolesPage } from "@/features/roles/RolesPage";

export default function Page() {
  return (
    <PermissionGuard permission="role:definition:read">
      <RolesPage />
    </PermissionGuard>
  );
}
