import React from "react";
import styles from "./Spacer.module.css";

export interface SpacerProps {
  className?: string;
  flex?: number | string;
}

export function Spacer({ className, flex = 1 }: SpacerProps) {
  return <div className={[styles.spacer, className].filter(Boolean).join(" ")} style={{ flex: String(flex) }} />;
}

Spacer.displayName = "Spacer";
