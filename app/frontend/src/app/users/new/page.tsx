import { Suspense } from "react";
import { PermissionGuard } from "@/components/PermissionGuard";
import { UserFormPage } from "@/features/users/UserFormPage";

export default function Page() {
  return (
    <PermissionGuard permission="user:account:create">
      <Suspense fallback={<div className="empty">加载中…</div>}>
        <UserFormPage />
      </Suspense>
    </PermissionGuard>
  );
}
