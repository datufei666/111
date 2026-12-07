"use client";

import { useMockStore } from "@/lib/store";
import { Icon } from "./Icon";

export function ToastStack() {
  const { toasts, dismissToast } = useMockStore();
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.tone === "success" ? "" : toast.tone}`}>
          <span className="toast-icon">
            <Icon name={toast.tone === "danger" ? "close" : toast.tone === "warn" ? "info" : "check"} size={14} />
          </span>
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button type="button" className="btn btn-icon btn-ghost" style={{ width: 24, height: 24 }} onClick={() => dismissToast(toast.id)} aria-label="关闭提示">
            <Icon name="close" size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
