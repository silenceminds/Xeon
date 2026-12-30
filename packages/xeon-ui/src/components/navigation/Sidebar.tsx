import React, { useEffect, useCallback } from "react";
import ReactDOM from "react-dom";
import styles from "./Sidebar.module.css";

export interface SidebarItem {
  label: string;
  href?: string;
  onClick?: () => void;
  active?: boolean;
}

export interface SidebarProps {
  open: boolean;
  onClose: () => void;
  items?: SidebarItem[];
  className?: string;
  children?: React.ReactNode;
}

export function Sidebar({ open, onClose, items, className, children }: SidebarProps) {
  if (!open) return null;

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return ReactDOM.createPortal(
    <>
      <div className={styles.backdrop} onClick={onClose} />
      <div className={[styles.panel, className].filter(Boolean).join(" ")} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close sidebar">
          ×
        </button>
        <nav className={styles.nav} aria-label="Sidebar">
          {items?.map((item, i) => (
            <a
              key={i}
              href={item.href}
              onClick={() => {
                item.onClick?.();
                onClose();
              }}
              className={[styles.item, item.active ? styles.active : null].filter(Boolean).join(" ")}
            >
              {item.label}
            </a>
          ))}
          {children}
        </nav>
      </div>
    </>,
    document.body
  );
}

Sidebar.displayName = "Sidebar";
