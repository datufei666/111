import { PermissionGuard } from "@/components/PermissionGuard";
import { PlatformUsersPage } from "@/features/platform-users/PlatformUsersPage";

export default function Page() {
  return (
    <PermissionGuard permission="platform:user:read">
      <PlatformUsersPage />
    </PermissionGuard>
  );
}
