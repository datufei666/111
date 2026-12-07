import type { ReactNode } from "react";
import { Icon } from "./Icon";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name="layers" size={22} />
      </div>
      <div className="empty-title">{title}</div>
      {description ? <div className="empty-sub">{description}</div> : null}
      {action ? <div style={{ marginTop: 14 }}>{action}</div> : null}
    </div>
  );
}
