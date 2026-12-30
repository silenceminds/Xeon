import React from "react";
import styles from "./GradientBackground.module.css";

export interface GradientBackgroundProps extends React.HTMLAttributes<HTMLDivElement> {
  colors?: string;
  angle?: string;
  animation?: "none" | "slow" | "fast";
  className?: string;
  children?: React.ReactNode;
}

export function GradientBackground({
  colors = "var(--xeon-primary), var(--xeon-info)",
  angle = "135deg",
  animation = "slow",
  className,
  children,
  ...props
}: GradientBackgroundProps) {
  return (
    <div
      className={[styles.root, styles[animation], className].filter(Boolean).join(" ")}
      style={{ background: `linear-gradient(${angle}, ${colors})`, ...props.style }}
      {...props}
    >
      {children}
    </div>
  );
}

GradientBackground.displayName = "GradientBackground";
