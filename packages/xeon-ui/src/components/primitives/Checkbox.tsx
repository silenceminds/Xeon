import React from "react";
import styles from "./Checkbox.module.css";

export interface CheckboxProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({ checked, defaultChecked, onChange, label, disabled, className }: CheckboxProps) {
  const [isChecked, setIsChecked] = React.useState(defaultChecked ?? false);
  const value = checked !== undefined ? checked : isChecked;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.checked;
    if (checked === undefined) setIsChecked(next);
    onChange?.(next);
  };

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={{ display: "flex", alignItems: "center", gap: "0.75rem", cursor: disabled ? "not-allowed" : "pointer" }}
    >
      <input
        type="checkbox"
        checked={value}
        onChange={handleChange}
        disabled={disabled}
        className={styles.checkbox}
        readOnly={checked !== undefined}
      />
      {label && <span className={styles.label}>{label}</span>}
    </div>
  );
}

Checkbox.displayName = "Checkbox";
