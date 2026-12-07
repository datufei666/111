import { PermissionGuard } from "@/components/PermissionGuard";
import { RoleEditorPage } from "@/features/roles/RoleEditorPage";

export default function Page() {
  return (
    <PermissionGuard permission="role:definition:manage">
      <RoleEditorPage mode="new" />
    </PermissionGuard>
  );
}
