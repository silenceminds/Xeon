import React from "react";
import styles from "./Tabs.module.css";

export interface Tab {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange?: (value: string) => void;
  className?: string;
  children?: React.ReactNode;
}

export function Tabs({ tabs, activeTab, onChange, className, children }: TabsProps) {
  const activeIndex = React.useMemo(() => tabs.findIndex((t) => t.value === activeTab), [tabs, activeTab]);

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} role="tablist" aria-label="Tabs">
      <div className={styles.list}>
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.value}
            disabled={tab.disabled}
            className={[styles.tab, activeTab === tab.value ? styles.active : null, tab.disabled ? styles.disabled : null].filter(Boolean).join(" ")}
            onClick={() => !tab.disabled && onChange?.(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        className={styles.indicator}
        style={{
          transform: activeIndex >= 0 ? `translateX(${activeIndex * 120}px)` : "translateX(0)",
        }}
        aria-hidden="true"
      />
      {children && <div className={styles.panels}>{children}</div>}
    </div>
  );
}

Tabs.displayName = "Tabs";
