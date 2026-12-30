/**
 * @xeon/studio — Palette Item
 * 
 * A single draggable component card rendered inside the Component Palette.
 * 
 * Props (arguments):
 *   component  — registry entry: { type, name, category, description?, icon? }
 *   onDragStart — called when the drag starts; receives (component, event)
 *   onClick     — called when the card is clicked; receives (component, event)
 * 
 * The card sets `application/xeon-component` drag data so the canvas drop
 * surface knows which component type is being dragged.
 * 
 * Vanilla JavaScript. Built on @xeon/runtime (h).
 */

import { h } from '@xeon/runtime';

const CATEGORY_ICONS = {
  layout: '📦',
  typography: '📝',
  forms: '📋',
  display: '🖼️',
  overlays: '🪟',
  navigation: '🧭',
  feedback: '⚡',
};

function slug(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'layout';
}

/**
 * Create one palette card for a component.
 * @param {object} component
 * @param {function} [onDragStart]
 * @param {function} [onClick]
 * @returns {HTMLElement}
 */
export function createPaletteItem(component, onDragStart, onClick) {
  const { type, name, category, description, icon } = component || {};
  const compType = type || name || '';
  const label = name || type || 'Component';
  const cat = String(category || 'layout').toLowerCase();
  const catLabel = cat.charAt(0).toUpperCase() + cat.slice(1);
  const itemIcon = icon || CATEGORY_ICONS[cat] || '📦';

  function handleDragStart(e) {
    if (e.dataTransfer) {
      e.dataTransfer.setData('application/xeon-component', String(compType));
      e.dataTransfer.setData('text/plain', label);
      e.dataTransfer.effectAllowed = 'copy';
    }
    if (typeof onDragStart === 'function') {
      onDragStart(component, e);
    }
  }

  function handleClick(e) {
    e.stopPropagation();
    if (typeof onClick === 'function') {
      onClick(component, e);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick(e);
    }
  }

  return h('div', {
    className: 'xeon-palette-item',
    draggable: true,
    ondragstart: handleDragStart,
    onclick: handleClick,
    onkeydown: handleKeyDown,
    role: 'button',
    tabindex: 0,
    'aria-label': `Add ${label}`,
    title: description ? `${label} — ${description}` : label,
  }, [
    h('div', { className: 'xeon-palette-item-icon' }, itemIcon),
    h('div', { className: 'xeon-palette-item-body' }, [
      h('div', { className: 'xeon-palette-item-name' }, label),
      description ? h('div', { className: 'xeon-palette-item-desc' }, description) : null,
    ]),
    h('span', {
      className: `xeon-palette-item-badge xeon-palette-badge--${slug(cat)}`,
    }, catLabel),
  ]);
}

export default { createPaletteItem };
