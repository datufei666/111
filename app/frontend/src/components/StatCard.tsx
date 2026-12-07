import { formatNumber } from "@/lib/format";
import { Icon, type IconName } from "./Icon";

interface StatCardProps {
  label: string;
  value: number;
  icon: IconName;
  tone?: "teal" | "violet" | "blue" | "amber" | "red";
  foot: string;
}

export function StatCard({ label, value, icon, tone = "teal", foot }: StatCardProps) {
  return (
    <div className="card stat card-hover" data-testid={`stat-${label}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className={`stat-icon ${tone}`}>
          <Icon name={icon} />
        </span>
      </div>
      <div className="stat-value">{formatNumber(value)}</div>
      <div className="stat-foot">
        <span className="live-dot" />
        {foot}
      </div>
    </div>
  );
}
