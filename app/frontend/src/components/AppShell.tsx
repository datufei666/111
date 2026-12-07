"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { metaFor } from "@/lib/navigation";
import { useMockStore } from "@/lib/store";
import { Sidebar } from "./Sidebar";
import { ToastStack } from "./ToastStack";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { persona, switchPersona, visibleUsers } = useMockStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const meta = metaFor(pathname);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <div className="shell" data-testid="app-shell">
      <Sidebar
        persona={persona}
        pathname={pathname}
        userCount={visibleUsers.length}
        mobileOpen={mobileOpen}
        onNavigate={() => setMobileOpen(false)}
      />
      <div className="main">
        <Topbar
          title={meta.title}
          breadcrumb={meta.breadcrumb}
          persona={persona}
          onSwitchPersona={switchPersona}
          onOpenMenu={() => setMobileOpen((prev) => !prev)}
        />
        <main className="content page-enter">{children}</main>
      </div>
      <ToastStack />
    </div>
  );
}
