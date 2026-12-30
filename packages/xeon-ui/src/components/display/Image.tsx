import React from "react";
import styles from "./Image.module.css";

export interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt?: string;
  width?: string | number;
  height?: string | number;
  radius?: "none" | "sm" | "md" | "lg" | "full";
  className?: string;
}

const RADIUS: Record<string, string> = {
  none: "0",
  sm: "var(--xeon-radius-sm)",
  md: "var(--xeon-radius-md)",
  lg: "var(--xeon-radius-lg)",
  full: "var(--xeon-radius-full)",
};

export function Image({ src, alt, width, height, radius = "md", className, ...props }: ImageProps) {
  return (
    <div
      className={[styles.wrapper, className].filter(Boolean).join(" ")}
      style={{ borderRadius: RADIUS[radius], overflow: "hidden", display: "inline-block" }}
    >
      <img src={src} alt={alt ?? ""} width={width} height={height} className={styles.img} {...props} />
    </div>
  );
}

Image.displayName = "Image";
