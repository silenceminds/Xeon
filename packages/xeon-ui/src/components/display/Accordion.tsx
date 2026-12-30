import React, { useState, useCallback } from "react";
import styles from "./Accordion.module.css";

export interface AccordionItem {
  title: string;
  content: string | React.ReactNode;
  disabled?: boolean;
}

export interface AccordionProps {
  items: AccordionItem[];
  multiple?: boolean;
  className?: string;
}

export function Accordion({ items, multiple = false, className }: AccordionProps) {
  const [open, setOpen] = useState<Set<number>>(new Set());

  const toggle = useCallback(
    (index: number) => {
      setOpen((prev) => {
        const next = new Set(prev);
        if (next.has(index)) {
          next.delete(index);
        } else {
          if (!multiple) next.clear();
          next.add(index);
        }
        return next;
      });
    },
    [multiple]
  );

  return (
    <div className={[styles.accordion, className].filter(Boolean).join(" ")} role="tablist" aria-multiselectable={multiple}>
      {items.map((item, i) => {
        const isOpen = open.has(i);
        return (
          <div key={i} className={styles.item}>
            <button
              type="button"
              className={[styles.trigger, isOpen ? styles.active : null, item.disabled ? styles.disabled : null].filter(Boolean).join(" ")}
              onClick={() => !item.disabled && toggle(i)}
              aria-expanded={isOpen}
              aria-controls={`xeon-accordion-panel-${i}`}
              disabled={item.disabled}
            >
              <span className={styles.triggerText}>{item.title}</span>
              <span className={styles.chevron} aria-hidden="true">
                {isOpen ? "▲" : "▼"}
              </span>
            </button>
            <div
              id={`xeon-accordion-panel-${i}`}
              className={[styles.panel, isOpen ? styles.open : null].filter(Boolean).join(" ")}
              hidden={!isOpen}
            >
              <div className={styles.panelContent}>{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

Accordion.displayName = "Accordion";
