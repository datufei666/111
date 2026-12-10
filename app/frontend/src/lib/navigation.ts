export interface NavItem {
  label: string;
  href: string;
  icon: string;
  permission?: string;
  match: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "概览",
    items: [
      { label: "权限工作台", href: "/", icon: "grid", match: "/" },
      { label: "我的权限", href: "/me/permissions", icon: "key", match: "/me/permissions" }
    ]
  },
  {
    title: "用户与角色",
    items: [
      { label: "机构用户", href: "/users", icon: "users", permission: "user:account:read", match: "/users" },
      { label: "平台用户", href: "/platform-users", icon: "user", permission: "platform:user:read", match: "/platform-users" },
      { label: "角色管理", href: "/roles", icon: "shield", permission: "role:definition:read", match: "/roles" },
      { label: "权限目录", href: "/permission-catalog", icon: "layers", permission: "permission:catalog:read", match: "/permission-catalog" }
    ]
  },
  {
    title: "RBAC 模块",
    items: [
      { label: "权限矩阵", href: "/rbac/matrix", icon: "grid", permission: "role:definition:read", match: "/rbac/matrix" },
      { label: "权限模拟器", href: "/rbac/simulator", icon: "key", permission: "role:definition:read", match: "/rbac/simulator" },
      { label: "角色分配", href: "/rbac/assign", icon: "users", permission: "user:role:assign", match: "/rbac/assign" }
    ]
  },
  {
    title: "组织与安全",
    items: [
      { label: "机构与校区", href: "/institutions", icon: "building", permission: "platform:institution:read", match: "/institutions" },
      { label: "审计日志", href: "/audit", icon: "scroll", permission: "audit:log:read", match: "/audit" }
    ]
  }
];

export const ROUTE_META: Record<string, { title: string; breadcrumb: string }> = {
  "/": { title: "权限工作台", breadcrumb: "概览" },
  "/me/permissions": { title: "我的权限", breadcrumb: "概览" },
  "/users": { title: "机构用户", breadcrumb: "用户与角色" },
  "/users/new": { title: "新建机构用户", breadcrumb: "机构用户" },
  "/roles": { title: "角色管理", breadcrumb: "用户与角色" },
  "/roles/new": { title: "新建机构角色", breadcrumb: "角色管理" },
  "/permission-catalog": { title: "权限目录", breadcrumb: "用户与角色" },
  "/rbac/matrix": { title: "RBAC 权限矩阵", breadcrumb: "RBAC 模块" },
  "/rbac/simulator": { title: "有效权限模拟器", breadcrumb: "RBAC 模块" },
  "/rbac/assign": { title: "RBAC 角色分配", breadcrumb: "RBAC 模块" },
  "/platform-users": { title: "平台用户", breadcrumb: "用户与角色" },
  "/platform-users/new": { title: "创建平台用户", breadcrumb: "平台用户" },
  "/institutions": { title: "机构与校区", breadcrumb: "组织与安全" },
  "/audit": { title: "审计日志", breadcrumb: "组织与安全" },
  "/forbidden": { title: "权限不足", breadcrumb: "安全" }
};

export function metaFor(pathname: string): { title: string; breadcrumb: string } {
  if (ROUTE_META[pathname]) return ROUTE_META[pathname];
  if (pathname.startsWith("/users/")) return { title: "用户详情", breadcrumb: "机构用户" };
  if (pathname.startsWith("/roles/")) return { title: "角色编辑", breadcrumb: "角色管理" };
  return { title: "权限中心", breadcrumb: "EduAuth" };
}

export function isNavActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/") return pathname === "/";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
