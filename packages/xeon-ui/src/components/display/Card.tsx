import React from "react";
import styles from "./Card.module.css";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "elevated" | "outlined" | "filled";
  padding?: "none" | "sm" | "md" | "lg";
  className?: string;
  children?: React.ReactNode;
}

const PADDING_CLASS: Record<string, string> = {
  none: "pNone",
  sm: "pSm",
  md: "pMd",
  lg: "pLg",
};

export function Card({ variant = "elevated", padding = "md", className, children, ...props }: CardProps) {
  return (
    <div
      className={[styles.card, styles[variant], styles[PADDING_CLASS[padding]], className].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}

Card.displayName = "Card";
