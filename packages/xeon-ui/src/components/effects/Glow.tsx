import React from "react";
import styles from "./Glow.module.css";

export interface GlowProps extends React.HTMLAttributes<HTMLDivElement> {
  color?: string;
  intensity?: "low" | "medium" | "high";
  className?: string;
  children?: React.ReactNode;
}

const INTENSITY: Record<string, string> = {
  low: "0 0 12px",
  medium: "0 0 24px",
  high: "0 0 40px",
};

export function Glow({ color = "var(--xeon-primary)", intensity = "medium", className, children, ...props }: GlowProps) {
  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ boxShadow: `${INTENSITY[intensity]} ${color}`, ...props.style }}
      {...props}
    >
      {children}
    </div>
  );
}

Glow.displayName = "Glow";
