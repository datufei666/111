"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/Badge";
import { Drawer } from "@/components/Drawer";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { getInstitutionName } from "@/lib/mock-data";
import { useMockStore } from "@/lib/store";
import type { AuditLog } from "@/lib/types";

function resultBadge(log: AuditLog) {
  if (log.result === "denied") return <Badge tone="danger">{log.errorCode ?? "拒绝"}</Badge>;
  if (log.result === "error") return <Badge tone="warning">失败</Badge>;
  return <Badge tone="success">成功</Badge>;
}

export function AuditPage() {
  const { visibleAudit, pushToast } = useMockStore();
  const [query, setQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [resultFilter, setResultFilter] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditLog | null>(null);
  const pageSize = 10;

  const actions = Array.from(new Map(visibleAudit.map((log) => [log.action, log.actionLabel])).entries());
  const filtered = useMemo(() => visibleAudit.filter((log) => {
    if (actionFilter && log.action !== actionFilter) return false;
    if (resultFilter && log.result !== resultFilter) return false;
    if (!query.trim()) return true;
    return [log.action, log.actionLabel, log.operator, log.target, log.errorCode, log.requestId].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  }), [actionFilter, query, resultFilter, visibleAudit]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageLogs = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const denied = visibleAudit.filter((log) => log.result === "denied").length;

  return (
    <div data-testid="audit-page">
      <PageHeader
        title="审计日志"
        subtitle="用户创建、角色变更、停用与权限拒绝都在这里；审计只追加，不提供修改/删除。"
        actions={<button type="button" className="btn" onClick={() => pushToast("已生成演示导出任务（原型不产生真实文件）。")}><Icon name="download" size={15} />导出演示</button>}
      />
      <div className="grid grid-4">
        <StatCard label="可见事件" value={visibleAudit.length} icon="scroll" foot="当前数据范围" />
        <StatCard label="成功" value={visibleAudit.filter((log) => log.result === "success").length} icon="check" tone="blue" foot="创建/更新/角色变更" />
        <StatCard label="拒绝" value={denied} icon="lock" tone="red" foot="权限/范围/上下文" />
        <StatCard label="保留策略" value={180} icon="layers" tone="amber" foot="天 · 只追加" />
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <div className="search">
            <Icon name="search" size={15} />
            <input className="input" aria-label="搜索审计" placeholder="搜索操作者、目标、请求 ID…" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
          </div>
          <select className="select" aria-label="动作筛选" value={actionFilter} onChange={(event) => { setActionFilter(event.target.value); setPage(1); }} style={{ width: 190 }}>
            <option value="">全部动作</option>
            {actions.map(([action, label]) => <option key={action} value={action}>{label}</option>)}
          </select>
          <select className="select" aria-label="结果筛选" value={resultFilter} onChange={(event) => { setResultFilter(event.target.value); setPage(1); }} style={{ width: 140 }}>
            <option value="">全部结果</option>
            <option value="success">成功</option>
            <option value="denied">拒绝</option>
          </select>
          <span className="spacer" />
          <span className="chip">只读审计</span>
        </div>
        <div className="table-wrap">
          <table className="data" data-testid="audit-table">
            <thead><tr><th>动作</th><th>操作者</th><th>目标</th><th>机构</th><th>结果</th><th>时间</th></tr></thead>
            <tbody>
              {pageLogs.length ? pageLogs.map((log) => (
                <tr key={log.id} data-testid={`audit-row-${log.id}`} style={{ cursor: "pointer" }} onClick={() => setSelected(log)}>
                  <td className="nowrap"><Badge tone={log.result === "denied" ? "danger" : "info"}>{log.actionLabel}</Badge></td>
                  <td><span className="user-name">{log.operator}</span><div className="user-sub">{log.operatorRole}</div></td>
                  <td>{log.target}</td>
                  <td className="muted">{getInstitutionName(log.institutionId)}</td>
                  <td>{resultBadge(log)}</td>
                  <td className="muted nowrap">{log.time}</td>
                </tr>
              )) : (
                <tr><td colSpan={6}><EmptyState title="没有匹配的审计事件" description="调整筛选条件，或切换到平台管理员查看全部。" /></td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <span>共 {filtered.length} 条 · 第 {currentPage} / {totalPages} 页</span>
          <div className="page-btns">
            <button type="button" className="page-btn" disabled={currentPage <= 1} onClick={() => setPage((prev) => Math.max(1, prev - 1))}>上一页</button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
              <button type="button" key={pageNumber} className={`page-btn ${pageNumber === currentPage ? "active" : ""}`} onClick={() => setPage(pageNumber)}>{pageNumber}</button>
            ))}
            <button type="button" className="page-btn" disabled={currentPage >= totalPages} onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}>下一页</button>
          </div>
        </div>
      </div>

      <Drawer open={Boolean(selected)} title={selected?.actionLabel ?? "审计详情"} subtitle={selected ? `${selected.time} · ${selected.operator} · ${selected.operatorRole}` : undefined} onClose={() => setSelected(null)}>
        {selected ? (
          <>
            <div className="chip-row" style={{ marginBottom: 14 }}>
              {resultBadge(selected)}
              <Badge tone="neutral">{selected.institutionId ? getInstitutionName(selected.institutionId) : "平台"}</Badge>
            </div>
            <div className="detail-list">
              {Object.entries(selected.detail).map(([key, value]) => (
                <div key={key} style={{ display: "contents" }}><div className="k">{key}</div><div className="v">{value}</div></div>
              ))}
              <div className="k">请求 ID</div><div className="v mono">{selected.requestId}</div>
            </div>
            <div className="divider" />
            <div style={{ color: "var(--faint)", fontSize: 10.5, lineHeight: 1.6 }}>审计记录只追加；生产环境应包含 IP、用户代理与脱敏后的详情。</div>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
