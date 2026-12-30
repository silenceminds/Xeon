import React from "react";
import styles from "./Switch.module.css";

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function Switch({ checked, defaultChecked, onChange, disabled, className }: SwitchProps) {
  const [isChecked, setIsChecked] = React.useState(defaultChecked ?? false);
  const value = checked !== undefined ? checked : isChecked;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.checked;
    if (checked === undefined) setIsChecked(next);
    onChange?.(next);
  };

  return (
    <label className={[styles.root, className].filter(Boolean).join(" ")} style={{ display: "inline-flex", alignItems: "center", cursor: disabled ? "not-allowed" : "pointer" }}>
      <input type="checkbox" checked={value} onChange={handleChange} disabled={disabled} className={styles.checkbox} readOnly={checked !== undefined} />
      <span className={styles.track} aria-hidden="true" />
    </label>
  );
}

Switch.displayName = "Switch";
