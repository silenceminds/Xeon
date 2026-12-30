import React from "react";
import styles from "./Navbar.module.css";

export interface NavbarLink {
  label: string;
  href?: string;
  onClick?: () => void;
  active?: boolean;
}

export interface NavbarProps {
  brand?: React.ReactNode;
  links?: NavbarLink[];
  className?: string;
  children?: React.ReactNode;
}

export function Navbar({ brand, links, className, children }: NavbarProps) {
  return (
    <nav className={[styles.navbar, className].filter(Boolean).join(" ")} aria-label="Main navigation">
      <div className={styles.inner}>
        {brand && <div className={styles.brand}>{brand}</div>}
        <div className={styles.links}>
          {links?.map((link, i) => (
            <a
              key={i}
              href={link.href}
              onClick={link.onClick}
              className={[styles.link, link.active ? styles.active : null].filter(Boolean).join(" ")}
            >
              {link.label}
            </a>
          ))}
          {children}
        </div>
      </div>
    </nav>
  );
}

Navbar.displayName = "Navbar";
