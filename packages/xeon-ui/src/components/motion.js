/**
 * @xeon/ui — Motion Components & 114-Animation Catalog
 *
 * Pure vanilla JS wrapper components around src/styles/animations.css.
 */

import { h } from '@xeon/runtime';
import { normalizeChildren, classes, mergeStyle } from './_utils.js';

const CATEGORIES = [
  ['Entrances & Fades', '0.65s', [
    'fade-in', 'fade-up', 'fade-down', 'fade-left', 'fade-right',
    'fade-up-sm', 'fade-down-sm', 'fade-scale', 'fade-blur', 'fade-rotate',
    'fade-bounce', 'fade-flip-x', 'fade-flip-y', 'fade-skew', 'fade-zoom-out',
    'fade-clip-up', 'fade-clip-down', 'fade-clip-left', 'fade-clip-right', 'fade-drop',
  ]],
  ['Slides & Reveals', '0.6s', [
    'slide-up', 'slide-down', 'slide-left', 'slide-right',
    'slide-up-spring', 'slide-down-spring', 'slide-left-spring', 'slide-right-spring',
    'curtain-open', 'curtain-down', 'reveal-expand-x', 'reveal-expand-y',
    'reveal-wipe', 'reveal-iris', 'drawer-in-left', 'drawer-in-right',
  ]],
  ['Zooms, Pops & Bounces', '0.7s', [
    'zoom-in', 'zoom-out', 'zoom-spring', 'pop-in', 'pop-bounce',
    'bounce-soft', 'bounce-high', 'elastic-in', 'rubber-band', 'jello',
    'tada', 'wobble', 'shake-x', 'shake-y',
  ]],
  ['Rotations, Flips & 3D', '2.4s', [
    'spin-slow', 'spin-fast', 'spin-reverse', 'spin-step',
    'flip-x', 'flip-y', 'flip-3d', 'tilt-3d',
    'swing', 'pendulum', 'orbit-float', 'gyro-x',
    'gyro-y', 'card-hover-3d', 'prism-turn', 'vortex',
  ]],
  ['Liquid Glass & Glow', '3s', [
    'liquid-sheen', 'liquid-morph', 'liquid-ripple', 'liquid-float',
    'glass-shimmer', 'glass-refract', 'glass-breathe', 'aurora-flow',
    'mesh-drift', 'glow-pulse', 'glow-ring', 'neon-flicker',
    'holo-sweep', 'caustic-wave', 'prism-border', 'iridescent',
  ]],
  ['Ambient, Float & Attention', '2.6s', [
    'float-soft', 'float-deep', 'float-drift', 'bob-slow',
    'breathe', 'heartbeat', 'ping-soft', 'pulse-scale',
    'pulse-opacity', 'radar-sweep', 'beacon', 'levitate',
    'sway', 'ripple-out', 'sparkle', 'twinkle',
  ]],
  ['Loaders, Text & Micro-Interactions', '1.6s', [
    'shimmer', 'skeleton-wave', 'progress-indeterminate', 'dots-bounce',
    'bars-wave', 'typing-cursor', 'text-gradient-flow', 'text-glow',
    'text-glitch', 'text-wave', 'button-press', 'icon-hop',
    'badge-pop', 'tab-indicator', 'border-dance', 'gradient-pan',
  ]],
];

function toLabel(name) {
  return name.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

const ANIMATION_CATALOG = CATEGORIES.flatMap(([category, defaultDuration, names]) =>
  names.map((name) => ({
    name,
    category,
    label: toLabel(name),
    defaultDuration,
  }))
);

/**
 * Motion — Apply any of the 114 GPU-accelerated Xeon animations to children
 * Props: name, duration, delay, iteration, timing, class, className, style, children
 */
function Motion(props) {
  const p = props || {};
  const { name = 'fade-up', duration, delay, iteration, timing, style, children } = p;
  const styleObj = {};
  if (duration != null) styleObj['--xeon-anim-duration'] = typeof duration === 'number' ? `${duration}ms` : duration;
  if (delay != null) styleObj['--xeon-anim-delay'] = typeof delay === 'number' ? `${delay}ms` : delay;
  if (iteration != null) styleObj['--xeon-anim-iteration'] = String(iteration);
  if (timing) styleObj['--xeon-anim-timing'] = timing;
  return h('div', {
    className: classes(`xeon-anim-${name}`, p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * AnimationGallery — Interactive categorized live gallery of all 114 animations
 * Props: category (optional initial filter), class, className, style
 */
function AnimationGallery(props) {
  const p = props || {};
  const { category = 'All', style } = p;
  const allCats = ['All', ...CATEGORIES.map(([c]) => c)];
  let activeCat = category;

  const grid = h('div', { className: 'xeon-anim-grid' });
  const filterRow = h('div', { role: 'tablist', 'aria-label': 'Animation categories', className: 'xeon-anim-filters' });

  function renderCards() {
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    const items = activeCat === 'All'
      ? ANIMATION_CATALOG
      : ANIMATION_CATALOG.filter((a) => a.category === activeCat);
    items.forEach((item) => {
      const preview = h('div', { className: `xeon-anim-preview xeon-anim-${item.name}` });
      const nameEl = h('span', { className: 'xeon-anim-name' }, item.label);
      const catEl = h('span', { className: 'xeon-anim-cat' }, `xeon-anim-${item.name}`);
      const card = h('button', {
        type: 'button',
        className: 'xeon-anim-card',
        title: `Click to replay & copy: xeon-anim-${item.name}`,
        onclick: () => {
          preview.className = 'xeon-anim-preview';
          void preview.offsetWidth;
          preview.className = `xeon-anim-preview xeon-anim-${item.name}`;
          if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(`xeon-anim-${item.name}`).catch(() => {});
          }
        },
      }, preview, nameEl, catEl);
      grid.appendChild(card);
    });
  }

  function renderFilters() {
    while (filterRow.firstChild) filterRow.removeChild(filterRow.firstChild);
    allCats.forEach((cat) => {
      const btn = h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(cat === activeCat),
        className: `xeon-anim-chip${cat === activeCat ? ' xeon-anim-chip--active' : ''}`,
        onclick: () => {
          activeCat = cat;
          renderFilters();
          renderCards();
        },
      }, cat);
      filterRow.appendChild(btn);
    });
  }

  if (typeof document !== 'undefined') {
    renderFilters();
    renderCards();
  }

  return h('div', {
    className: classes('xeon-anim-gallery', p),
    style: mergeStyle(null, style),
  }, filterRow, grid);
}

export { Motion, AnimationGallery, ANIMATION_CATALOG };
export default { Motion, AnimationGallery, ANIMATION_CATALOG };
