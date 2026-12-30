import React, { useState, useRef, useCallback, useEffect } from "react";
import ReactDOM from "react-dom";
import styles from "./Tooltip.module.css";

export interface TooltipProps {
  content: string;
  position?: "top" | "bottom" | "left" | "right";
  disabled?: boolean;
  className?: string;
  children?: React.ReactNode;
}

const OFFSET = 10;

export function Tooltip({ content, position = "top", disabled, className, children }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const anchorRef = useRef<HTMLElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const show = useCallback(() => {
    if (disabled) return;
    setVisible(true);
  }, [disabled]);

  const hide = useCallback(() => setVisible(false), []);

  useEffect(() => {
    if (!visible || !anchorRef.current || !tooltipRef.current) return;

    const anchor = anchorRef.current.getBoundingClientRect();
    const tooltip = tooltipRef.current.getBoundingClientRect();
    const scrollX = window.pageXOffset;
    const scrollY = window.pageYOffset;

    let left = 0;
    let top = 0;

    if (position === "top") {
      left = anchor.left + anchor.width / 2 - tooltip.width / 2 + scrollX;
      top = anchor.top - tooltip.height - OFFSET + scrollY;
    } else if (position === "bottom") {
      left = anchor.left + anchor.width / 2 - tooltip.width / 2 + scrollX;
      top = anchor.bottom + OFFSET + scrollY;
    } else if (position === "left") {
      left = anchor.left - tooltip.width - OFFSET + scrollX;
      top = anchor.top + anchor.height / 2 - tooltip.height / 2 + scrollY;
    } else {
      left = anchor.right + OFFSET + scrollX;
      top = anchor.top + anchor.height / 2 - tooltip.height / 2 + scrollY;
    }

    tooltipRef.current.style.left = `${left}px`;
    tooltipRef.current.style.top = `${top}px`;
  }, [visible, position]);

  return (
    <>
      <span
        ref={anchorRef}
        className={[styles.trigger, className].filter(Boolean).join(" ")}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        style={{ display: "inline-flex" }}
      >
        {children}
      </span>
      {visible && (
        ReactDOM.createPortal(
          <div ref={tooltipRef} className={styles.tip} data-position={position} role="tooltip">
            {content}
          </div>,
          document.body
        )
      )}
    </>
  );
}

Tooltip.displayName = "Tooltip";
