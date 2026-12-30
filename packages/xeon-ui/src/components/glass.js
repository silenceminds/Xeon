/**
 * @xeon/ui — Real Glassmorphism, Liquid Glass & 16 Intelligent Color Palettes
 *
 * Pure vanilla JS + CSS custom properties.
 */

import { h } from '@xeon/runtime';
import { normalizeChildren, classes, mergeStyle } from './_utils.js';

const PALETTE_CATALOG = [
  { id: 'aurora', name: 'aurora', label: 'Aurora', description: 'Indigo, cyan & violet northern glow', primary: '#6366f1', secondary: '#06b6d4', accent: '#a855f7', swatch: 'linear-gradient(135deg, #6366f1, #06b6d4, #a855f7)' },
  { id: 'obsidian', name: 'obsidian', label: 'Obsidian', description: 'Deep slate, silver & electric blue', primary: '#38bdf8', secondary: '#64748b', accent: '#cbd5e1', swatch: 'linear-gradient(135deg, #0f172a, #64748b, #38bdf8)' },
  { id: 'sunset', name: 'sunset', label: 'Sunset', description: 'Coral, amber & magenta warmth', primary: '#f97316', secondary: '#f59e0b', accent: '#ec4899', swatch: 'linear-gradient(135deg, #f97316, #f59e0b, #ec4899)' },
  { id: 'emerald', name: 'emerald', label: 'Emerald', description: 'Teal, mint & deep forest calm', primary: '#10b981', secondary: '#14b8a6', accent: '#34d399', swatch: 'linear-gradient(135deg, #059669, #10b981, #34d399)' },
  { id: 'cyber', name: 'cyber', label: 'Cyber', description: 'Neon fuchsia, cyan & void navy', primary: '#e879f9', secondary: '#22d3ee', accent: '#a855f7', swatch: 'linear-gradient(135deg, #e879f9, #22d3ee, #0f172a)' },
  { id: 'crystal', name: 'crystal', label: 'Crystal', description: 'Frosted pearl, ice blue & soft indigo', primary: '#60a5fa', secondary: '#bae6fd', accent: '#a5b4fc', swatch: 'linear-gradient(135deg, #e0f2fe, #93c5fd, #c4b5fd)' },
  { id: 'ocean', name: 'ocean', label: 'Ocean', description: 'Deep Pacific, cerulean & seafoam', primary: '#0284c7', secondary: '#06b6d4', accent: '#2dd4bf', swatch: 'linear-gradient(135deg, #0369a1, #06b6d4, #2dd4bf)' },
  { id: 'crimson', name: 'crimson', label: 'Crimson', description: 'Ruby, rose & warm gold', primary: '#e11d48', secondary: '#fb7185', accent: '#f59e0b', swatch: 'linear-gradient(135deg, #be123c, #e11d48, #fb7185)' },
  { id: 'solar', name: 'solar', label: 'Solar', description: 'Amber, saffron & burnt orange', primary: '#d97706', secondary: '#f59e0b', accent: '#fbbf24', swatch: 'linear-gradient(135deg, #b45309, #f59e0b, #fde047)' },
  { id: 'nebula', name: 'nebula', label: 'Nebula', description: 'Cosmic purple, indigo & starlight pink', primary: '#8b5cf6', secondary: '#6366f1', accent: '#f472b6', swatch: 'linear-gradient(135deg, #4f46e5, #8b5cf6, #f472b6)' },
  { id: 'mint', name: 'mint', label: 'Mint', description: 'Fresh mint, eucalyptus & soft sky', primary: '#14b8a6', secondary: '#5eead4', accent: '#38bdf8', swatch: 'linear-gradient(135deg, #0d9488, #2dd4bf, #7dd3fc)' },
  { id: 'royal', name: 'royal', label: 'Royal', description: 'Deep sapphire, imperial gold & violet', primary: '#2563eb', secondary: '#4338ca', accent: '#eab308', swatch: 'linear-gradient(135deg, #1e3a8a, #2563eb, #eab308)' },
  { id: 'sakura', name: 'sakura', label: 'Sakura', description: 'Blossom pink, soft plum & pearl', primary: '#ec4899', secondary: '#f9a8d4', accent: '#c084fc', swatch: 'linear-gradient(135deg, #f472b6, #f9a8d4, #c084fc)' },
  { id: 'sandstone', name: 'sandstone', label: 'Sandstone', description: 'Warm taupe, terracotta & sage', primary: '#c2410c', secondary: '#a8a29e', accent: '#65a30d', swatch: 'linear-gradient(135deg, #78716c, #c2410c, #f59e0b)' },
  { id: 'forest', name: 'forest', label: 'Forest', description: 'Pine, moss & warm amber', primary: '#15803d', secondary: '#4d7c0f', accent: '#84cc16', swatch: 'linear-gradient(135deg, #14532d, #15803d, #84cc16)' },
  { id: 'titanium', name: 'titanium', label: 'Titanium', description: 'Brushed steel, platinum & electric cyan', primary: '#475569', secondary: '#94a3b8', accent: '#38bdf8', swatch: 'linear-gradient(135deg, #1e293b, #64748b, #cbd5e1)' },
];

// ── WCAG Contrast & Palette Intelligence Helpers ─────────────────────────

function hexToRgb(hex) {
  const s = String(hex || '#000000').replace('#', '').trim();
  const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s.padEnd(6, '0').slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function computeContrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

function getIntelligenceReport(palette) {
  const entry = typeof palette === 'string'
    ? (PALETTE_CATALOG.find((p) => p.id === palette) || PALETTE_CATALOG[0])
    : (palette || PALETTE_CATALOG[0]);
  const onDark = computeContrastRatio(entry.primary, '#0f172a');
  const onLight = computeContrastRatio(entry.primary, '#ffffff');
  const recommendedTextOnPrimary = computeContrastRatio(entry.primary, '#ffffff') >= computeContrastRatio(entry.primary, '#0f172a')
    ? '#ffffff'
    : '#0f172a';
  const score = Math.max(onDark, onLight);
  const wcag = score >= 7 ? 'AAA' : score >= 4.5 ? 'AA' : score >= 3 ? 'AA-Large' : 'Low';
  return {
    id: entry.id,
    label: entry.label,
    primary: entry.primary,
    onDarkContrast: onDark,
    onLightContrast: onLight,
    recommendedTextOnPrimary,
    wcag,
  };
}

/**
 * LiquidGlass — Physical Fresnel liquid glass container
 * Props: blur, radius, tint, elevation, interactive, padding, class, className, style, children
 */
function LiquidGlass(props) {
  const p = props || {};
  const { blur, radius, tint, elevation = 'md', interactive = false, padding, style, children } = p;
  const styleObj = {};
  if (blur) styleObj['--lg-blur'] = typeof blur === 'number' ? `${blur}px` : blur;
  if (radius) styleObj['--lg-radius'] = typeof radius === 'number' ? `${radius}px` : radius;
  if (tint) styleObj['--lg-tint'] = tint;
  if (padding) styleObj.padding = padding;
  return h('div', {
    className: classes(
      `liquid-glass liquid-glass--${elevation}${interactive ? ' liquid-glass--interactive' : ''}`,
      p
    ),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * GlassCard — Elevated frosted glassmorphism card
 * Props: padding, radius, interactive, glow, class, className, style, children
 */
function GlassCard(props) {
  const p = props || {};
  const { padding, radius, interactive = true, glow = false, style, children } = p;
  const styleObj = {};
  if (padding) styleObj.padding = padding;
  if (radius) styleObj.borderRadius = typeof radius === 'number' ? `${radius}px` : radius;
  return h('div', {
    className: classes(
      `glass-surface glass-card${interactive ? ' glass-card--interactive' : ''}${glow ? ' glass-card--glow' : ''}`,
      p
    ),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * GlassNav — Floating translucent liquid glass navigation bar
 * Props: sticky, floating, ariaLabel, class, className, style, children
 */
function GlassNav(props) {
  const p = props || {};
  const { sticky = true, floating = true, ariaLabel = 'Primary navigation', style, children } = p;
  return h('nav', {
    'aria-label': ariaLabel,
    className: classes(
      `liquid-glass-nav${sticky ? ' liquid-glass-nav--sticky' : ''}${floating ? ' liquid-glass-nav--floating' : ''}`,
      p
    ),
    style: mergeStyle(null, style),
  }, ...normalizeChildren(children));
}

/**
 * GlassButton — Tactile pill-shaped liquid glass button
 * Props: variant, size, type, disabled, action, onClick, onclick, ariaLabel, class, className, style, children
 */
function GlassButton(props) {
  const p = props || {};
  const {
    variant = 'default', size = 'md', type = 'button', disabled,
    action, onClick, onclick, ariaLabel, 'aria-label': ariaLabelAttr, style, children,
  } = p;
  const handler = onClick || onclick || action;
  return h('button', {
    type,
    disabled: disabled || undefined,
    'aria-label': ariaLabel || ariaLabelAttr || undefined,
    className: classes(`liquid-glass-btn liquid-glass-btn--${variant} liquid-glass-btn--${size}`, p),
    style: mergeStyle(null, style),
    onclick: handler || undefined,
  }, ...normalizeChildren(children));
}

/**
 * PalettePicker — Interactive color palette switcher (16 palettes by default)
 * Props: palettes, active, onChange, onchange, ariaLabel, class, className, style
 */
function PalettePicker(props) {
  const p = props || {};
  const {
    palettes = PALETTE_CATALOG,
    active = 'aurora',
    onChange,
    onchange,
    ariaLabel = 'Color palette',
    style,
  } = p;
  const changeHandler = onChange || onchange;
  const current = active || (typeof document !== 'undefined' && document.documentElement.getAttribute('data-palette')) || 'aurora';

  const buttons = palettes.map((pal) => {
    const id = typeof pal === 'string' ? pal : pal.id;
    const found = PALETTE_CATALOG.find((d) => d.id === id);
    const label = typeof pal === 'string' ? (found?.label || pal) : (pal.label || pal.id);
    const swatch = typeof pal === 'string'
      ? (found?.swatch || 'var(--xeon-primary)')
      : (pal.swatch || found?.swatch || 'var(--xeon-primary)');
    const isActive = id === current;

    return h('button', {
      type: 'button',
      role: 'radio',
      'aria-checked': String(isActive),
      'aria-label': `Palette: ${label}`,
      title: label,
      className: `palette-swatch${isActive ? ' palette-swatch--active' : ''}`,
      style: { background: swatch },
      onclick: (e) => {
        if (typeof document !== 'undefined') {
          document.documentElement.setAttribute('data-palette', id);
        }
        const group = e && e.currentTarget && e.currentTarget.parentElement;
        if (group && group.querySelectorAll) {
          group.querySelectorAll('.palette-swatch').forEach((btn) => {
            btn.classList.remove('palette-swatch--active');
            btn.setAttribute('aria-checked', 'false');
          });
          e.currentTarget.classList.add('palette-swatch--active');
          e.currentTarget.setAttribute('aria-checked', 'true');
        }
        if (changeHandler) changeHandler(id);
      },
    });
  });

  return h('div', {
    role: 'radiogroup',
    'aria-label': ariaLabel,
    className: classes('theme-picker', p),
    style: mergeStyle({ flexWrap: 'wrap' }, style),
  }, ...buttons);
}

export {
  LiquidGlass, GlassCard, GlassNav, GlassButton, PalettePicker,
  PALETTE_CATALOG, computeContrastRatio, getIntelligenceReport,
};
export default {
  LiquidGlass, GlassCard, GlassNav, GlassButton, PalettePicker,
  PALETTE_CATALOG, computeContrastRatio, getIntelligenceReport,
};
