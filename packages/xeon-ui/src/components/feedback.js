/**
 * @xeon/ui — Feedback & visual effect components
 *
 * Vanilla JavaScript feedback/effect primitives that return DOM elements.
 */

import { h } from '@xeon/runtime';
import { normalizeChildren, classes, variantClass, resolveColor, mergeStyle } from './_utils.js';

/**
 * Alert — accessible alert notification
 * Props: variant, type, message, class, className, style, children
 */
function Alert(props) {
  const p = props || {};
  const { variant, type, message, style, children } = p;
  const resolvedVariant = variant || type || 'info';
  return h('div', {
    role: 'alert',
    'aria-live': 'polite',
    className: classes(`alert ${variantClass(resolvedVariant, 'alert')}`, p),
    style: mergeStyle(null, style),
  },
    message ? h('span', { className: 'alert-message' }, message) : null,
    ...normalizeChildren(children)
  );
}

/**
 * Progress — accessible progress bar
 * Props: value, max, variant, ariaLabel, class, className, style
 */
function Progress(props) {
  const p = props || {};
  const { value = 0, max = 100, variant = 'primary', ariaLabel = 'Progress', style } = p;
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(safeMax, Math.max(0, Number(value) || 0));
  const pct = (clamped / safeMax) * 100;
  return h('div', {
    role: 'progressbar',
    'aria-label': ariaLabel,
    'aria-valuenow': String(clamped),
    'aria-valuemin': '0',
    'aria-valuemax': String(safeMax),
    className: classes(`progress ${variantClass(variant, 'progress')}`, p),
    style: mergeStyle(null, style),
  },
    h('div', { className: 'progress-track' },
      h('div', { className: 'progress-bar', style: { width: `${pct}%` } })
    )
  );
}

/**
 * Spinner — accessible loading spinner
 * Props: size, ariaLabel, class, className, style
 */
function Spinner(props) {
  const p = props || {};
  const { size = 'md', ariaLabel = 'Loading', style } = p;
  return h('div', {
    role: 'status',
    'aria-label': ariaLabel,
    className: classes(`spinner spinner--${size}`, p),
    style: mergeStyle(null, style),
  }, h('span', { className: 'spinner-ring', 'aria-hidden': 'true' }));
}

/**
 * GlassPanel — frosted-glass surface panel
 * Props: blur, padding, class, className, style, children
 */
function GlassPanel(props) {
  const p = props || {};
  const { blur, padding, style, children } = p;
  const styleObj = {};
  if (blur) {
    styleObj.backdropFilter = `blur(${blur})`;
    styleObj.webkitBackdropFilter = `blur(${blur})`;
  }
  if (padding) styleObj.padding = padding;
  return h('div', {
    className: classes('glass-panel', p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * GradientBackground — gradient background panel
 * Props: colors, angle, animation, padding, class, className, style, children
 */
function GradientBackground(props) {
  const p = props || {};
  const { colors, angle = '135deg', animation, padding, style, children } = p;
  const styleObj = {};
  if (colors) {
    styleObj.background = `linear-gradient(${angle}, ${colors})`;
  }
  if (padding) styleObj.padding = padding;
  return h('div', {
    className: classes('gradient-background', p, animation ? `gradient-background--${animation}` : ''),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * BlurBackdrop — blurred backdrop wrapper
 * Props: blur, class, className, style, children
 */
function BlurBackdrop(props) {
  const p = props || {};
  const { blur, style, children } = p;
  const styleObj = {};
  if (blur) {
    styleObj.backdropFilter = `blur(${blur})`;
    styleObj.webkitBackdropFilter = `blur(${blur})`;
  }
  return h('div', {
    className: classes('blur-backdrop', p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Glow — ambient glow effect wrapper
 * Props: color, intensity, class, className, style, children
 */
function Glow(props) {
  const p = props || {};
  const { color = 'primary', intensity = 'md', style, children } = p;
  const resolved = resolveColor(color);
  const styleObj = {};
  if (resolved) styleObj['--xeon-glow-color'] = resolved;
  return h('div', {
    className: classes(`glow glow--${intensity}`, p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

export { Alert, Progress, Spinner, GlassPanel, GradientBackground, BlurBackdrop, Glow };
export default { Alert, Progress, Spinner, GlassPanel, GradientBackground, BlurBackdrop, Glow };
