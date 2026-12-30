import React from "react";
import styles from "./Grid.module.css";

export interface GridProps {
  columns?: string;
  gap?: string;
  className?: string;
  children?: React.ReactNode;
}

export function Grid({ columns = "repeat(auto-fit, minmax(240px, 1fr))", gap = "1rem", className, children }: GridProps) {
  return (
    <div
      className={[styles.grid, className].filter(Boolean).join(" ")}
      style={{ gridTemplateColumns: columns, gap }}
    >
      {children}
    </div>
  );
}

Grid.displayName = "Grid";
