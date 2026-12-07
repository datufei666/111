import { PermissionGuard } from "@/components/PermissionGuard";
import { PermissionCatalogPage } from "@/features/permissions/PermissionCatalogPage";

export default function Page() {
  return (
    <PermissionGuard permission="permission:catalog:read">
      <PermissionCatalogPage />
    </PermissionGuard>
  );
}
