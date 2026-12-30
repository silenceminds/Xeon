import React, { useEffect, useRef } from "react";
import styles from "./Toast.module.css";

export interface ToastProps {
  type?: "info" | "success" | "warning" | "danger";
  message: string;
  duration?: number;
  onClose?: () => void;
  className?: string;
}

const TYPE_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  info: { bg: "var(--xeon-info-light)", text: "#1e3a8a", dot: "var(--xeon-info)" },
  success: { bg: "var(--xeon-success-light)", text: "#065f46", dot: "var(--xeon-success)" },
  warning: { bg: "var(--xeon-warning-light)", text: "#78350f", dot: "var(--xeon-warning)" },
  danger: { bg: "var(--xeon-danger-light)", text: "#991b1b", dot: "var(--xeon-danger)" },
};

export function Toast({ type = "info", message, duration = 5000, onClose, className }: ToastProps) {
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const colors = TYPE_COLORS[type] ?? TYPE_COLORS.info;

  useEffect(() => {
    if (duration && duration > 0) {
      timer.current = setTimeout(() => onClose?.(), duration);
    }
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [duration, onClose]);

  return (
    <div
      className={[styles.toast, styles[type], className].filter(Boolean).join(" ")}
      style={{
        background: colors.bg,
        color: colors.text,
      }}
      role="alert"
      aria-live="polite"
    >
      <span className={styles.dot} style={{ backgroundColor: colors.dot }} aria-hidden="true" />
      <span className={styles.message}>{message}</span>
      <button type="button" className={styles.dismiss} onClick={() => onClose?.()} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}

Toast.displayName = "Toast";
