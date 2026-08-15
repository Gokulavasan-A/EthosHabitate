"use client";

import { useEffect, useRef } from "react";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { panelStyle } from "../styles";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useFocusTrap(panelRef, open, onCancel);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-6"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Dismiss"
        className="absolute inset-0"
        style={{
          backgroundColor: "rgba(17, 17, 17, 0.28)",
          backdropFilter: "blur(4px)",
          WebkitBackdropFilter: "blur(4px)",
        }}
        onClick={busy ? undefined : onCancel}
      />

      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="admin-confirm-title"
        aria-describedby={description ? "admin-confirm-desc" : undefined}
        tabIndex={-1}
        className="relative z-10 w-full max-w-md max-h-[85dvh] overflow-y-auto p-7 md:p-8"
        style={{
          ...panelStyle(),
          backgroundColor: "rgba(255, 255, 255, 0.92)",
          boxShadow: "0 24px 80px rgba(0,0,0,0.16)",
          color: "#111111",
        }}
      >
        <p
          className="text-[10px] font-bold tracking-[0.28em] uppercase mb-3"
          style={{ color: danger ? "#b42318" : "#8a7048" }}
        >
          {danger ? "Destructive action" : "Please confirm"}
        </p>
        <h2
          id="admin-confirm-title"
          className="font-sans font-black text-xl md:text-2xl uppercase tracking-[-0.03em] leading-tight"
          style={{ color: "#111111" }}
        >
          {title}
        </h2>
        {description && (
          <p
            id="admin-confirm-desc"
            className="mt-3 text-sm leading-relaxed"
            style={{ color: "#333333" }}
          >
            {description}
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex items-center justify-center px-5 py-3 text-[10px] font-bold tracking-[0.2em] uppercase border transition-colors disabled:opacity-40"
            style={
              danger
                ? {
                    borderColor: "#b42318",
                    backgroundColor: "#b42318",
                    color: "#ffffff",
                  }
                : {
                    borderColor: "#111111",
                    backgroundColor: "#111111",
                    color: "#ffffff",
                  }
            }
          >
            {busy ? "Working…" : confirmLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="inline-flex items-center justify-center px-5 py-3 text-[10px] font-bold tracking-[0.16em] uppercase border transition-colors disabled:opacity-40"
            style={{
              borderColor: "rgba(17,17,17,0.2)",
              color: "#111111",
              backgroundColor: "rgba(255,255,255,0.7)",
            }}
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
