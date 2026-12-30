import React from "react";
import styles from "./Divider.module.css";

export interface DividerProps {
  orientation?: "horizontal" | "vertical";
  variant?: "solid" | "dashed" | "dotted";
  className?: string;
}

export function Divider({ orientation = "horizontal", variant = "solid", className }: DividerProps) {
  return (
    <div
      className={[styles.divider, styles[orientation], styles[variant], className].filter(Boolean).join(" ")}
      role="separator"
      aria-orientation={orientation}
    />
  );
}

Divider.displayName = "Divider";
