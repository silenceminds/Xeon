import React from "react";
import styles from "./Stack.module.css";

export interface StackProps {
  gap?: string;
  align?: "start" | "center" | "end" | "stretch";
  className?: string;
  children?: React.ReactNode;
}

export function Stack({ gap = "1rem", align = "start", className, children }: StackProps) {
  return (
    <div
      className={[styles.stack, className].filter(Boolean).join(" ")}
      style={{ gap, alignItems: align }}
    >
      {children}
    </div>
  );
}

Stack.displayName = "Stack";
