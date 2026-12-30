import React from "react";
import styles from "./Avatar.module.css";

export interface AvatarProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string;
  alt?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  fallback?: string;
  className?: string;
}

const SIZE_MAP: Record<string, { width: string; height: string; fontSize: string }> = {
  xs: { width: "24px", height: "24px", fontSize: "0.75rem" },
  sm: { width: "32px", height: "32px", fontSize: "0.875rem" },
  md: { width: "40px", height: "40px", fontSize: "1rem" },
  lg: { width: "56px", height: "56px", fontSize: "1.25rem" },
  xl: { width: "80px", height: "80px", fontSize: "1.75rem" },
};

export function Avatar({ src, alt, size = "md", fallback, className, ...props }: AvatarProps) {
  const dims = SIZE_MAP[size];
  const initials = fallback || (alt ? alt.split(/\s+/).map((w) => w[0]).join("").toUpperCase().slice(0, 2) : "?");

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} style={{ width: dims.width, height: dims.height }}>
      {src ? (
        <img src={src} alt={alt ?? ""} className={styles.img} {...props} />
      ) : (
        <div className={styles.fallback} style={{ fontSize: dims.fontSize, fontWeight: 700 }}>
          {initials}
        </div>
      )}
    </div>
  );
}

Avatar.displayName = "Avatar";
