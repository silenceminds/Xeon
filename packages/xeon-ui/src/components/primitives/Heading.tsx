import React from "react";
import styles from "./Heading.module.css";

export interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  level?: "h1" | "h2" | "h3" | "h4";
  className?: string;
  children?: React.ReactNode;
}

type HeadingTag = "h1" | "h2" | "h3" | "h4";

const LEVEL_TAG: Record<string, HeadingTag> = {
  h1: "h1",
  h2: "h2",
  h3: "h3",
  h4: "h4",
};

const LEVEL_SIZE: Record<string, string> = {
  h1: "var(--xeon-text-3xl)",
  h2: "var(--xeon-text-2xl)",
  h3: "var(--xeon-text-xl)",
  h4: "var(--xeon-text-lg)",
};

const LEVEL_WEIGHT: Record<string, string> = {
  h1: "800",
  h2: "700",
  h3: "600",
  h4: "600",
};

export function Heading({ level = "h1", className, children, ...props }: HeadingProps) {
  const Component: HeadingTag = LEVEL_TAG[level] ?? "h1";
  return (
    <Component
      className={[styles.heading, styles[level], className].filter(Boolean).join(" ")}
      style={{ fontSize: LEVEL_SIZE[level], fontWeight: LEVEL_WEIGHT[level] }}
      {...props}
    >
      {children}
    </Component>
  );
}

Heading.displayName = "Heading";
