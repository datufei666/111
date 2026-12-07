import { PermissionGuard } from "@/components/PermissionGuard";
import { PlatformUserFormPage } from "@/features/platform-users/PlatformUserFormPage";

export default function Page() {
  return (
    <PermissionGuard permission="platform:user:create">
      <PlatformUserFormPage />
    </PermissionGuard>
  );
}
