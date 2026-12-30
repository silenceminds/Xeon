import React from "react";
import styles from "./Text.module.css";

export interface TextProps extends React.HTMLAttributes<HTMLElement> {
  as?: "p" | "span" | "div" | "small" | "label";
  color?: string;
  size?: "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "3xl";
  weight?: "light" | "normal" | "medium" | "semibold" | "bold";
  align?: "left" | "center" | "right" | "justify";
  italic?: boolean;
  uppercase?: boolean;
  muted?: boolean;
}

const SIZE_MAP: Record<string, string> = {
  xs: "var(--xeon-text-xs)",
  sm: "var(--xeon-text-sm)",
  base: "var(--xeon-text-base)",
  lg: "var(--xeon-text-lg)",
  xl: "var(--xeon-text-xl)",
  "2xl": "var(--xeon-text-2xl)",
  "3xl": "var(--xeon-text-3xl)",
};

const WEIGHT_MAP: Record<string, string> = {
  light: "300",
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
};

export function Text({
  as: Component = "p",
  color,
  size = "base",
  weight = "normal",
  align,
  italic,
  uppercase,
  muted,
  className,
  children,
  ...props
}: TextProps) {
  return (
    <Component
      className={[styles.text, className].filter(Boolean).join(" ")}
      style={{
        color: color || (muted ? "var(--xeon-text-muted)" : undefined),
        fontSize: SIZE_MAP[size],
        fontWeight: WEIGHT_MAP[weight],
        textAlign: align,
        fontStyle: italic ? "italic" : undefined,
        textTransform: uppercase ? "uppercase" : undefined,
      }}
      {...props}
    >
      {children}
    </Component>
  );
}

Text.displayName = "Text";
