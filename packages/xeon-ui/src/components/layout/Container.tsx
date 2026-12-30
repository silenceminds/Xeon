import React from "react";
import styles from "./Container.module.css";

export interface ContainerProps {
  layout?: "flex" | "grid" | "stack" | "block";
  gap?: string;
  padding?: string;
  width?: string;
  height?: string;
  maxWidth?: string;
  margin?: string;
  className?: string;
  children?: React.ReactNode;
}

export function Container({
  layout = "block",
  gap,
  padding,
  width,
  height,
  maxWidth,
  margin,
  className,
  children,
}: ContainerProps) {
  return (
    <div
      className={[styles.container, styles[layout], className].filter(Boolean).join(" ")}
      style={{ gap, padding, width, height, maxWidth, margin }}
    >
      {children}
    </div>
  );
}

Container.displayName = "Container";
