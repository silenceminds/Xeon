import React from "react";
import styles from "./Skeleton.module.css";

export interface SkeletonProps {
  width?: string;
  height?: string;
  className?: string;
  pulse?: boolean;
}

export function Skeleton({ width = "100%", height = "1rem", className, pulse = true }: SkeletonProps) {
  return (
    <div
      className={[styles.skeleton, pulse ? styles.pulse : null, className].filter(Boolean).join(" ")}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

Skeleton.displayName = "Skeleton";
