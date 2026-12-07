import Link from "next/link";
import { useMockStore } from "@/lib/store";
import { Icon } from "./Icon";

interface ForbiddenViewProps {
  need?: string;
  from?: string;
}

export function ForbiddenView({ need, from }: ForbiddenViewProps) {
  const { persona } = useMockStore();
  return (
    <div className="lock-screen" data-testid="forbidden-view">
      <div className="lock-card">
        <div className="lock-orb">
          <Icon name="lock" size={30} />
        </div>
        <h1 className="lock-title">权限不足</h1>
        <p className="lock-sub">
          当前身份 <strong style={{ color: "var(--text)" }}>{persona.name} · {persona.title}</strong> 没有访问该页面所需的权限点。后端会返回 403，并且不会泄露目标资源是否存在。
        </p>
        <div className="lock-code">{need ?? "未知权限"}</div>
        <div className="lock-actions">
          <Link className="btn btn-primary" href="/">
            <Icon name="grid" size={15} />
            返回工作台
          </Link>
          <Link className="btn" href="/me/permissions">
            <Icon name="key" size={15} />
            查看我的权限
          </Link>
        </div>
        <div className="lock-meta">
          来源：{from ?? "直接访问"} · 审计事件：<span className="mono">PERMISSION_DENIED</span> · 数据范围：{persona.scope}
        </div>
      </div>
    </div>
  );
}
