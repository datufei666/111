import Link from "next/link";
import { isNavActive, NAV_GROUPS } from "@/lib/navigation";
import { can } from "@/lib/permissions";
import type { Persona } from "@/lib/types";
import { Icon, type IconName } from "./Icon";

interface SidebarProps {
  persona: Persona;
  pathname: string;
  userCount: number;
  mobileOpen?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ persona, pathname, userCount, mobileOpen = false, onNavigate }: SidebarProps) {
  return (
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`} data-testid="sidebar">
      <Link className="brand" href="/" onClick={onNavigate}>
        <span className="brand-mark">E</span>
        <span>
          <span className="brand-name">EduAuth</span>
          <br />
          <span className="brand-sub">Permission Studio</span>
        </span>
      </Link>
      <nav aria-label="主导航">
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((item) => !item.permission || can(persona, item.permission));
          if (!items.length) return null;
          return (
            <div className="nav-group" key={group.title}>
              <div className="nav-group-title">{group.title}</div>
              {items.map((item) => {
                const active = isNavActive(pathname, item);
                return (
                  <Link
                    key={item.href}
                    className={`nav-link ${active ? "active" : ""}`}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className="nav-icon">
                      <Icon name={item.icon as IconName} />
                    </span>
                    <span className="nav-label">{item.label}</span>
                    {item.href === "/users" ? <span className="nav-badge">{userCount}</span> : null}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>
      <div className="sidebar-foot">
        <span className="live-dot" />
        <span>权限服务正常 · V2.0</span>
      </div>
    </aside>
  );
}
