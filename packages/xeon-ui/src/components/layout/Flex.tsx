import React from "react";
import styles from "./Flex.module.css";

export interface FlexProps {
  justify?: "start" | "center" | "end" | "between" | "around" | "evenly";
  align?: "start" | "center" | "end" | "stretch" | "baseline";
  direction?: "row" | "row-reverse" | "column" | "column-reverse";
  gap?: string;
  wrap?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export function Flex({
  justify = "start",
  align = "start",
  direction = "row",
  gap,
  wrap = true,
  className,
  children,
}: FlexProps) {
  return (
    <div
      className={[styles.flex, className].filter(Boolean).join(" ")}
      style={{
        display: "flex",
        justifyContent: justify,
        alignItems: align,
        flexDirection: direction,
        gap,
        flexWrap: wrap ? "wrap" : "nowrap",
      }}
    >
      {children}
    </div>
  );
}

Flex.displayName = "Flex";
