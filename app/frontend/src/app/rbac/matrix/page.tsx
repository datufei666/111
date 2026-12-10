import { PermissionGuard } from "@/components/PermissionGuard";
import { PermissionMatrixPage } from "@/features/rbac/PermissionMatrixPage";

export default function Page() {
  return (
    <PermissionGuard permission="role:definition:read">
      <PermissionMatrixPage />
    </PermissionGuard>
  );
}
