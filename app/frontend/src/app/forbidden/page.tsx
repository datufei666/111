import { Suspense } from "react";
import { ForbiddenPage } from "@/features/auth/ForbiddenPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="empty">加载中…</div>}>
      <ForbiddenPage />
    </Suspense>
  );
}
