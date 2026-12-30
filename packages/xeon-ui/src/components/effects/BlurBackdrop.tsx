import React from "react";
import styles from "./BlurBackdrop.module.css";

export interface BlurBackdropProps extends React.HTMLAttributes<HTMLDivElement> {
  blur?: string;
  opacity?: string;
  className?: string;
  children?: React.ReactNode;
}

export function BlurBackdrop({ blur = "16px", opacity = "0.6", className, children, ...props }: BlurBackdropProps) {
  return (
    <div
      className={[styles.panel, className].filter(Boolean).join(" ")}
      style={{ backdropFilter: `blur(${blur})`, WebkitBackdropFilter: `blur(${blur})`, background: `rgba(255,255,255,${opacity})`, ...props.style }}
      {...props}
    >
      {children}
    </div>
  );
}

BlurBackdrop.displayName = "BlurBackdrop";
