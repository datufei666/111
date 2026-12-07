import { PermissionGuard } from "@/components/PermissionGuard";
import { UsersPage } from "@/features/users/UsersPage";

export default function Page() {
  return (
    <PermissionGuard permission="user:account:read">
      <UsersPage />
    </PermissionGuard>
  );
}
