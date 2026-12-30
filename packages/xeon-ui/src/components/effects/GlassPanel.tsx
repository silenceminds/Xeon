import React from "react";
import styles from "./GlassPanel.module.css";

export interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  blur?: string;
  border?: string;
  className?: string;
  children?: React.ReactNode;
}

export function GlassPanel({ blur = "12px", border = "1px solid rgba(255,255,255,0.18)", className, children, ...props }: GlassPanelProps) {
  return (
    <div
      className={[styles.panel, className].filter(Boolean).join(" ")}
      style={{ backdropFilter: `blur(${blur})`, WebkitBackdropFilter: `blur(${blur})`, border, ...props.style }}
      {...props}
    >
      {children}
    </div>
  );
}

GlassPanel.displayName = "GlassPanel";
