import type { Metadata } from "next";
import "./globals.css";
import { MockStoreProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "EduAuth · 教育数据平台权限中心",
  description: "基于 PROJECT_PRD_V2 的权限管理前端原型"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <MockStoreProvider>
          <AppShell>{children}</AppShell>
        </MockStoreProvider>
      </body>
    </html>
  );
}
