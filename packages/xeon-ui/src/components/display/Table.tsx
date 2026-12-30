import React from "react";
import styles from "./Table.module.css";

export interface TableColumn {
  key: string;
  label: string;
  width?: string;
  align?: "left" | "center" | "right";
}

export interface TableProps<T extends Record<string, unknown> = Record<string, unknown>> {
  columns: TableColumn[];
  data: T[];
  className?: string;
  rowKey?: keyof T | ((row: T, index: number) => string | number);
}

export function Table<T extends Record<string, unknown>>({ columns, data, className, rowKey }: TableProps<T>) {
  const getKey = (row: T, index: number): string => {
    if (typeof rowKey === "function") return String(rowKey(row, index));
    if (rowKey) return String(row[rowKey] ?? index);
    return String(index);
  };

  return (
    <div className={[styles.wrapper, className].filter(Boolean).join(" ")} role="table" aria-label="Data table">
      <table className={styles.table} cellPadding={0} cellSpacing={0}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={styles.th} style={{ width: col.width, textAlign: col.align }} scope="col">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => {
            const key = getKey(row, i);
            return (
              <tr key={key} className={styles.tr}>
                {columns.map((col) => (
                  <td key={col.key} className={styles.td} style={{ textAlign: col.align }}>
                    {String(row[col.key] ?? "")}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

Table.displayName = "Table";
