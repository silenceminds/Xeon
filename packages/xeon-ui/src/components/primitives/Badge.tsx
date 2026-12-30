import React from "react";
import styles from "./Badge.module.css";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "primary" | "secondary" | "success" | "warning" | "danger" | "info";
  className?: string;
  children?: React.ReactNode;
}

export function Badge({ variant = "primary", className, children, ...props }: BadgeProps) {
  return (
    <span className={[styles.badge, styles[variant], className].filter(Boolean).join(" ")} {...props}>
      {children}
    </span>
  );
}

Badge.displayName = "Badge";
