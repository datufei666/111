import { PermissionGuard } from "@/components/PermissionGuard";
import { AuditPage } from "@/features/audit/AuditPage";

export default function Page() {
  return (
    <PermissionGuard permission="audit:log:read">
      <AuditPage />
    </PermissionGuard>
  );
}
