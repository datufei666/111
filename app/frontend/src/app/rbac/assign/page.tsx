import { PermissionGuard } from "@/components/PermissionGuard";
import { RoleAssignmentPage } from "@/features/rbac/RoleAssignmentPage";

export default function Page() {
  return (
    <PermissionGuard permission="user:role:assign">
      <RoleAssignmentPage />
    </PermissionGuard>
  );
}
