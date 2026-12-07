"use client";

import { useEffect, useRef, useState } from "react";
import { PERSONAS, getCampusName, getDepartmentName, getInstitutionName } from "@/lib/mock-data";
import type { Persona, PersonaId } from "@/lib/types";
import { Avatar } from "./Badge";
import { Icon } from "./Icon";

interface TopbarProps {
  title: string;
  breadcrumb: string;
  persona: Persona;
  onSwitchPersona: (id: PersonaId) => void;
  onOpenMenu: () => void;
}

function contextInfo(persona: Persona) {
  if (persona.id === "platform_admin" || persona.id === "platform_operator") {
    return { label: "平台上下文", value: "全部机构" };
  }
  if (persona.id === "learner") {
    return { label: "身份上下文", value: "仅本人" };
  }
  const institution = getInstitutionName(persona.institutionId);
  if (persona.deptId) return { label: "机构上下文", value: `${institution} · ${getDepartmentName(persona.deptId)}` };
  if (persona.campusId) return { label: "机构上下文", value: `${institution} · ${getCampusName(persona.campusId)}` };
  return { label: "机构上下文", value: institution };
}

export function Topbar({ title, breadcrumb, persona, onSwitchPersona, onOpenMenu }: TopbarProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const context = contextInfo(persona);

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("click", onDocumentClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocumentClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header className="topbar">
      <button type="button" className="btn btn-icon mobile-menu" onClick={onOpenMenu} aria-label="打开导航">
        <Icon name="menu" />
      </button>
      <div className="crumbs">
        <span className="crumb-prefix">EduAuth</span>
        <span className="sep">/</span>
        <span>{breadcrumb}</span>
        <span className="sep">/</span>
        <span className="crumb-current">{title}</span>
      </div>
      <div className="topbar-spacer" />
      <div className="context-pill">
        <Icon name="building" size={15} />
        <span>{context.label}</span>
        <strong>{context.value}</strong>
      </div>
      <div ref={menuRef} style={{ position: "relative" }}>
        <button
          type="button"
          className="persona-btn"
          aria-haspopup="true"
          aria-expanded={open}
          onClick={(event) => {
            event.stopPropagation();
            setOpen((prev) => !prev);
          }}
          data-testid="persona-switcher"
        >
          <Avatar name={persona.name} color={persona.avatarColor} size="sm" />
          <span className="persona-meta">
            <span className="persona-name">{persona.name}</span>
            <span className="persona-role">
              {persona.title} · {persona.scope}
            </span>
          </span>
          <span className="nav-icon">
            <Icon name="chevron" size={15} />
          </span>
        </button>
        {open ? (
          <div className="persona-popover open" data-testid="persona-menu" style={{ position: "absolute", top: 52, right: 0 }}>
            <div className="persona-popover-title">切换演示身份 · 权限即时变化</div>
            {PERSONAS.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`persona-option ${item.id === persona.id ? "active" : ""}`}
                onClick={() => {
                  onSwitchPersona(item.id);
                  setOpen(false);
                }}
                data-testid={`persona-option-${item.id}`}
              >
                <Avatar name={item.name} color={item.avatarColor} size="sm" />
                <span className="po-meta">
                  <span className="po-name">
                    {item.name} · {item.title}
                  </span>
                  <span className="po-role">{item.scope}</span>
                </span>
                {item.id === persona.id ? <span className="po-check">✓</span> : null}
              </button>
            ))}
            <div className="divider" />
            <div style={{ padding: "0 10px 8px", color: "var(--faint)", fontSize: 10.5, lineHeight: 1.5 }}>
              切换后会按新身份重新渲染导航和页面；无权限页面会显示 403。
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
