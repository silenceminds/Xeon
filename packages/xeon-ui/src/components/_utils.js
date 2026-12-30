/**
 * @xeon/ui — Shared internal utilities for vanilla JS components
 */

export function normalizeChildren(children) {
  if (children == null || children === false || children === true) return [];
  const arr = Array.isArray(children) ? children.flat(Infinity) : [children];
  return arr.filter((c) => c != null && c !== false && c !== true);
}

/**
 * Merge base class names with user-supplied `class` or `className`.
 */
export function classes(base, propsOrClassName, extra) {
  let userClass = '';
  if (typeof propsOrClassName === 'string') {
    userClass = propsOrClassName;
  } else if (propsOrClassName && typeof propsOrClassName === 'object') {
    userClass = propsOrClassName.className || propsOrClassName.class || '';
  }
  return [base, extra || '', userClass].filter(Boolean).join(' ');
}

const KNOWN_VARIANTS = {
  primary: 'primary',
  secondary: 'secondary',
  ghost: 'ghost',
  danger: 'danger',
  error: 'danger',
  success: 'success',
  warning: 'warning',
  info: 'info',
  elevated: 'elevated',
  outlined: 'outlined',
  outline: 'outlined',
  filled: 'filled',
  accent: 'accent',
  default: 'secondary',
};

export function variantClass(variant, base) {
  if (!variant) return '';
  const mapped = KNOWN_VARIANTS[String(variant).toLowerCase()] || String(variant);
  return `${base}--${mapped}`;
}

const COLOR_TOKEN_MAP = {
  primary: 'var(--xeon-color-primary)',
  secondary: 'var(--xeon-color-secondary)',
  accent: 'var(--xeon-color-accent)',
  success: 'var(--xeon-color-success)',
  warning: 'var(--xeon-color-warning)',
  danger: 'var(--xeon-color-error)',
  error: 'var(--xeon-color-error)',
  info: 'var(--xeon-color-info)',
  surface: 'var(--xeon-color-surface)',
  background: 'var(--xeon-color-background)',
  bg: 'var(--xeon-bg)',
  text: 'var(--xeon-color-text-primary)',
  'text-primary': 'var(--xeon-color-text-primary)',
  'text-secondary': 'var(--xeon-color-text-secondary)',
  'text-muted': 'var(--xeon-color-text-muted)',
  muted: 'var(--xeon-color-text-muted)',
  inverse: 'var(--xeon-color-inverse)',
};

/**
 * Resolve a Xeon color prop: semantic token name -> CSS var, or raw CSS color passed through.
 */
export function resolveColor(color) {
  if (!color) return undefined;
  const str = String(color).trim();
  if (!str) return undefined;
  if (COLOR_TOKEN_MAP[str]) return COLOR_TOKEN_MAP[str];
  if (str.startsWith('--')) return `var(${str})`;
  return str;
}

/**
 * Convert a style prop (object or string) safely into an object or string.
 */
export function mergeStyle(baseObj, userStyle) {
  if (!userStyle) {
    return baseObj && Object.keys(baseObj).length > 0 ? baseObj : null;
  }
  if (typeof userStyle === 'string') {
    if (!baseObj || Object.keys(baseObj).length === 0) return userStyle;
    const inline = Object.entries(baseObj)
      .filter(([, v]) => v != null && v !== '')
      .map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}:${v}`)
      .join(';');
    return inline ? `${inline};${userStyle}` : userStyle;
  }
  return { ...(baseObj || {}), ...userStyle };
}

/**
 * Attach a one-time Escape key listener to an overlay element when connected.
 */
export function attachEscapeKey(el, onClose) {
  if (!el || typeof onClose !== 'function' || typeof window === 'undefined') return el;
  const handler = (e) => {
    if (e.key === 'Escape') {
      if (!el.isConnected) {
        window.removeEventListener('keydown', handler);
        return;
      }
      onClose(e);
    }
  };
  window.addEventListener('keydown', handler);
  return el;
}
