"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useMockStore } from "@/lib/store";
import { ForbiddenView } from "./ForbiddenView";

interface PermissionGuardProps {
  permission?: string;
  children: ReactNode;
}

export function PermissionGuard({ permission, children }: PermissionGuardProps) {
  const router = useRouter();
  const { can } = useMockStore();
  const allowed = !permission || can(permission);

  useEffect(() => {
    if (!allowed && permission) {
      router.replace(`/forbidden?need=${encodeURIComponent(permission)}`);
    }
  }, [allowed, permission, router]);

  if (!allowed) return <ForbiddenView need={permission} />;
  return <>{children}</>;
}
