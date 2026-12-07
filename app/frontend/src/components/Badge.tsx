import type { ReactNode } from "react";
import { SCOPE_LABELS } from "@/lib/mock-data";
import type { ScopeType } from "@/lib/types";

type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "violet";

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`badge badge-${tone}`}>
      <span className="badge-dot" />
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: "active" | "membership" | "disabled" }) {
  if (status === "disabled") return <Badge tone="danger">账号停用</Badge>;
  if (status === "membership") return <Badge tone="warning">任职停用</Badge>;
  return <Badge tone="success">启用</Badge>;
}

export function ScopePill({ scopeType, label }: { scopeType: ScopeType; label?: string }) {
  return (
    <span className={`scope-pill ${scopeType}`}>
      {label ?? SCOPE_LABELS[scopeType]}
    </span>
  );
}

export function Avatar({ name, color, size = "md" }: { name: string; color: string; size?: "sm" | "md" | "lg" }) {
  const className = size === "sm" ? "avatar avatar-sm" : size === "lg" ? "avatar avatar-lg" : "avatar";
  return (
    <span className={className} style={{ background: color }} aria-hidden="true">
      {name.trim().slice(0, 1) || "?"}
    </span>
  );
}
