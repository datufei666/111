import { PermissionGuard } from "@/components/PermissionGuard";
import { InstitutionsPage } from "@/features/institutions/InstitutionsPage";

export default function Page() {
  return (
    <PermissionGuard permission="platform:institution:read">
      <InstitutionsPage />
    </PermissionGuard>
  );
}
