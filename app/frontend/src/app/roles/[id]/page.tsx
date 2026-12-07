"use client";

import { useParams } from "next/navigation";
import { PermissionGuard } from "@/components/PermissionGuard";
import { RoleEditorPage } from "@/features/roles/RoleEditorPage";

export default function Page() {
  const params = useParams<{ id: string }>();
  return (
    <PermissionGuard permission="role:definition:read">
      <RoleEditorPage mode="edit" roleId={params.id} />
    </PermissionGuard>
  );
}
