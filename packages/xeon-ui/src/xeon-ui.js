/**
 * @xeon/ui — Vanilla JavaScript UI components for Xeon frontend
 *
 * 50 accessible, themed components built with vanilla JS + CSS custom properties.
 * Load `dist/styles.css` (or `src/styles/globals.css`) for full component styles.
 */

// ── Fallback token injection (only if globals.css is not already loaded) ──

const FALLBACK_TOKENS = `
  :root {
    --xeon-bg: #ffffff;
    --xeon-bg-secondary: #f8fafc;
    --xeon-bg-tertiary: #f1f5f9;
    --xeon-surface: #ffffff;
    --xeon-text: #0f172a;
    --xeon-text-secondary: #475569;
    --xeon-text-muted: #64748b;
    --xeon-text-inverse: #ffffff;
    --xeon-border: #e2e8f0;
    --xeon-border-hover: #cbd5e1;
    --xeon-border-focus: #6366f1;
    --xeon-primary: #6366f1;
    --xeon-primary-hover: #4f46e5;
    --xeon-primary-active: #4338ca;
    --xeon-primary-light: #eef2ff;
    --xeon-primary-text: #312e81;
    --xeon-secondary: #64748b;
    --xeon-accent: #10b981;
    --xeon-success: #22c55e;
    --xeon-warning: #f59e0b;
    --xeon-danger: #ef4444;
    --xeon-info: #3b82f6;

    /* Aliases for --xeon-color-* */
    --xeon-color-primary: var(--xeon-primary);
    --xeon-color-secondary: var(--xeon-secondary);
    --xeon-color-accent: var(--xeon-accent);
    --xeon-color-success: var(--xeon-success);
    --xeon-color-warning: var(--xeon-warning);
    --xeon-color-error: var(--xeon-danger);
    --xeon-color-danger: var(--xeon-danger);
    --xeon-color-info: var(--xeon-info);
    --xeon-color-surface: var(--xeon-surface);
    --xeon-color-background: var(--xeon-bg-secondary);
    --xeon-color-text-primary: var(--xeon-text);
    --xeon-color-text-secondary: var(--xeon-text-secondary);
    --xeon-color-text-muted: var(--xeon-text-muted);
    --xeon-color-inverse: var(--xeon-text-inverse);

    --xeon-spacing-xs: 0.25rem;
    --xeon-spacing-sm: 0.5rem;
    --xeon-spacing-md: 1rem;
    --xeon-spacing-lg: 1.5rem;
    --xeon-spacing-xl: 2rem;
    --xeon-spacing-xxl: 3rem;
    --xeon-radius-none: 0;
    --xeon-radius-sm: 8px;
    --xeon-radius-md: 12px;
    --xeon-radius-lg: 16px;
    --xeon-radius-xl: 24px;
    --xeon-radius-full: 9999px;
    --xeon-font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    --xeon-z-dropdown: 1000;
    --xeon-z-modal: 2000;
    --xeon-z-tooltip: 3000;
    --xeon-z-toast: 4000;
  }

  [data-theme="dark"] {
    --xeon-bg: #0f172a;
    --xeon-bg-secondary: #020617;
    --xeon-bg-tertiary: #1e293b;
    --xeon-surface: #1e293b;
    --xeon-text: #f8fafc;
    --xeon-text-secondary: #cbd5e1;
    --xeon-text-muted: #94a3b8;
    --xeon-text-inverse: #0f172a;
    --xeon-border: #334155;
    --xeon-border-hover: #475569;
  }

  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --xeon-bg: #0f172a;
      --xeon-bg-secondary: #020617;
      --xeon-bg-tertiary: #1e293b;
      --xeon-surface: #1e293b;
      --xeon-text: #f8fafc;
      --xeon-text-secondary: #cbd5e1;
      --xeon-text-muted: #94a3b8;
      --xeon-text-inverse: #0f172a;
      --xeon-border: #334155;
      --xeon-border-hover: #475569;
    }
  }
`;

function hasLoadedGlobalStyles() {
  if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return true;
  if (document.getElementById('xeon-tokens')) return true;
  try {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--xeon-primary');
    return Boolean(val && val.trim());
  } catch {
    return false;
  }
}

if (typeof document !== 'undefined' && !hasLoadedGlobalStyles()) {
  const style = document.createElement('style');
  style.id = 'xeon-tokens';
  style.textContent = FALLBACK_TOKENS;
  document.head.appendChild(style);
}

// ── Re-exports ───────────────────────────────────────────────────────────

export * from './index.js';

import {
  Container, Stack, Grid, Flex, Section, Divider, Spacer, Box,
  Text, Heading, Paragraph, Label, Caption,
  Input, Button, Checkbox, Switch, Select, Textarea, Radio, Form,
  Card, Badge, Avatar, Image, List, Table, Skeleton, Accordion, Carousel,
  Modal, Dialog, Tooltip, Toast, Popover, Drawer,
  Navbar, Sidebar, Tabs, Breadcrumb, Pagination, Link, Menu,
  Alert, Progress, Spinner, GlassPanel, GradientBackground, BlurBackdrop, Glow,
  LiquidGlass, GlassCard, GlassNav, GlassButton, PalettePicker,
  PALETTE_CATALOG, computeContrastRatio, getIntelligenceReport,
  Scene3D, ArchStructure,
  Motion, AnimationGallery, ANIMATION_CATALOG,
} from './index.js';

export default {
  Container, Stack, Grid, Flex, Section, Divider, Spacer, Box,
  Text, Heading, Paragraph, Label, Caption,
  Input, Button, Checkbox, Switch, Select, Textarea, Radio, Form,
  Card, Badge, Avatar, Image, List, Table, Skeleton, Accordion, Carousel,
  Modal, Dialog, Tooltip, Toast, Popover, Drawer,
  Navbar, Sidebar, Tabs, Breadcrumb, Pagination, Link, Menu,
  Alert, Progress, Spinner, GlassPanel, GradientBackground, BlurBackdrop, Glow,
  LiquidGlass, GlassCard, GlassNav, GlassButton, PalettePicker,
  Scene3D, ArchStructure,
  Motion, AnimationGallery,
  PALETTE_CATALOG, ANIMATION_CATALOG, computeContrastRatio, getIntelligenceReport,
};
