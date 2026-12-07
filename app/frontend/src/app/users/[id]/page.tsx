import { PermissionGuard } from "@/components/PermissionGuard";
import { UserDetailPage } from "@/features/users/UserDetailPage";

export default function Page() {
  return (
    <PermissionGuard permission="user:account:read">
      <UserDetailPage />
    </PermissionGuard>
  );
}
