/**
 * @xeon/studio — Component Palette
 * 
 * Left-sidebar component palette for Xeon Studio. Lets users browse
 * components by category, search/filter them, and drag (or click) them onto
 * the canvas.
 * 
 * API:
 *   createPalette(store, registry) -> HTMLElement
 * 
 *   store   — optional core store. When a component is clicked the palette
 *             notifies the store using the first of these it supports:
 *               store.addComponent(payload)
 *               store.dispatch({ type: 'ADD_COMPONENT', payload })
 *               store.add(payload)
 *             plus optional store.onComponentAdded(payload).
 *   registry — array of component metadata:
 *               { type, name, category, description?, icon?, props? }
 *             categories: Layout, Typography, Forms, Display, Overlay,
 *             Navigation, Feedback.
 * 
 * Vanilla JavaScript. Built on @xeon/runtime (h). No React, no build step.
 */

import { h } from '@xeon/runtime';
import { createPaletteItem } from './palette-item.js';

export const PALETTE_CATEGORIES = [
  { id: 'layout', label: 'Layout', icon: '📦' },
  { id: 'typography', label: 'Typography', icon: '📝' },
  { id: 'forms', label: 'Forms', icon: '📋' },
  { id: 'display', label: 'Display', icon: '🖼️' },
  { id: 'overlays', label: 'Overlays', icon: '🪟' },
  { id: 'navigation', label: 'Navigation', icon: '🧭' },
  { id: 'feedback', label: 'Feedback', icon: '⚡' },
];

export const CATEGORY_COLORS = {
  layout: { bg: '#eef2ff', border: '#c7d2fe', text: '#4338ca' },
  typography: { bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8' },
  forms: { bg: '#f0fdf4', border: '#bbf7d0', text: '#15803d' },
  display: { bg: '#f8fafc', border: '#cbd5e1', text: '#475569' },
  overlays: { bg: '#faf5ff', border: '#ead3fc', text: '#6b21a8' },
  navigation: { bg: '#eff6ff', border: '#bae6fd', text: '#0891b2' },
  feedback: { bg: '#fefce8', border: '#fef08a', text: '#854d0e' },
};

const STYLE_ID = 'xeon-palette-styles';
const MOBILE_BREAKPOINT = 640;

function classes(...parts) {
  return parts.filter(Boolean).join(' ');
}

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
/* ── Xeon Studio — Component Palette ── */

.xeon-palette {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 280px;
  background: var(--xeon-bg-secondary, #f8fafc);
  border-right: 1px solid var(--xeon-border, #e2e8f0);
  z-index: 10;
  flex-shrink: 0;
  transition: width 0.2s ease;
}
.xeon-palette--collapsed {
  width: 56px;
  overflow: hidden;
}

.xeon-palette-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid var(--xeon-border, #e2e8f0);
  background: var(--xeon-bg, #ffffff);
  flex-shrink: 0;
}

.xeon-palette-title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--xeon-text, #0f172a);
}

.xeon-palette-search {
  width: 100%;
  padding: 8px 10px;
  font-size: 0.875rem;
  line-height: 1;
  border: 1px solid var(--xeon-border, #e2e8f0);
  border-radius: var(--xeon-radius-sm, 8px);
  background: var(--xeon-surface, #ffffff);
  color: var(--xeon-text, #0f172a);
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.xeon-palette-search::placeholder {
  color: var(--xeon-text-muted, #94a3b8);
}
.xeon-palette-search:focus {
  border-color: var(--xeon-border-focus, #6366f1);
  box-shadow: var(--xeon-focus-ring, 0 0 0 3px rgb(99 102 241 / 0.45));
}

.xeon-palette-tabs {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  padding: 4px 8px;
  scrollbar-width: none;
  flex-shrink: 0;
}
.xeon-palette-tabs::-webkit-scrollbar {
  display: none;
}

.xeon-palette-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  font-size: 0.8rem;
  font-weight: 600;
  border: 1px solid transparent;
  border-radius: var(--xeon-radius-sm, 8px);
  background: transparent;
  color: var(--xeon-text-muted, #64748b);
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}
.xeon-palette-tab:hover {
  background: var(--xeon-bg-tertiary, #f1f5f9);
  color: var(--xeon-text, #0f172a);
}
.xeon-palette-tab--active {
  background: var(--xeon-primary-light, #eef2ff);
  color: var(--xeon-primary-text, #312e81);
  border-color: var(--xeon-border-focus, #6366f1);
  box-shadow: inset 0 0 0 1px var(--xeon-border-focus, #6366f1);
}

.xeon-palette-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  overflow-y: auto;
  flex: 1;
}

.xeon-palette-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--xeon-border, #e2e8f0);
  border-radius: var(--xeon-radius-md, 12px);
  background: var(--xeon-surface, #ffffff);
  color: var(--xeon-text, #0f172a);
  cursor: pointer;
  transition: transform 0.1s ease, border-color 0.15s ease,
    box-shadow 0.15s ease, background-color 0.15s ease;
  text-decoration: none;
}
.xeon-palette-item:hover {
  border-color: var(--xeon-border-hover, #cbd5e1);
  box-shadow: var(--xeon-shadow-sm, 0 1px 2px 0 rgb(0 0 0 / 0.05));
  transform: translateY(-1px);
}
.xeon-palette-item:active {
  background: var(--xeon-secondary, #f1f5f9);
  transform: translateY(0);
}
.xeon-palette-item[draggable='true'] {
  -webkit-app-region: no-drag;
}

.xeon-palette-item-icon {
  font-size: 1.25rem;
  width: 24px;
  text-align: center;
  line-height: 1;
  flex-shrink: 0;
}

.xeon-palette-item-body {
  flex: 1;
  min-width: 0;
}

.xeon-palette-item-name {
  font-size: 0.875rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.xeon-palette-item-desc {
  font-size: 0.725rem;
  color: var(--xeon-text-muted, #64748b);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.xeon-palette-item-badge {
  font-size: 0.65rem;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  white-space: nowrap;
  flex-shrink: 0;
  border: 1px solid;
}

/* Per-category badge colors */
.xeon-palette-badge--layout {
  background: #eef2ff;
  color: #4338ca;
  border-color: #c7d2fe;
}
.xeon-palette-badge--typography {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #bfdbfe;
}
.xeon-palette-badge--forms {
  background: #f0fdf4;
  color: #15803d;
  border-color: #bbf7d0;
}
.xeon-palette-badge--display {
  background: #f8fafc;
  color: #475569;
  border-color: #cbd5e1;
}
.xeon-palette-badge--overlay,
.xeon-palette-badge--overlays {
  background: #faf5ff;
  color: #6b21a8;
  border-color: #ead3fc;
}
.xeon-palette-badge--navigation {
  background: #eff6ff;
  color: #0891b2;
  border-color: #bae6fd;
}
.xeon-palette-badge--feedback {
  background: #fefce8;
  color: #854d0e;
  border-color: #fef08a;
}

.xeon-palette-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 12px;
  color: var(--xeon-text-muted, #64748b);
  text-align: center;
}
.xeon-palette-empty-title {
  margin: 6px 0 2px 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--xeon-text, #0f172a);
}
.xeon-palette-empty-desc {
  font-size: 0.75rem;
}

/* Collapsed state: hide text, show icons + toggle only */
.xeon-palette--collapsed .xeon-palette-title,
.xeon-palette--collapsed .xeon-palette-search,
.xeon-palette--collapsed .xeon-palette-tabs,
.xeon-palette--collapsed .xeon-palette-list,
.xeon-palette--collapsed .xeon-palette-item-name,
.xeon-palette--collapsed .xeon-palette-item-desc,
.xeon-palette--collapsed .xeon-palette-item-badge,
.xeon-palette--collapsed .xeon-palette-empty,
.xeon-palette--collapsed .xeon-palette-empty-title,
.xeon-palette--collapsed .xeon-palette-empty-desc {
  display: none !important;
}
.xeon-palette--collapsed .xeon-palette-header {
  justify-content: center;
  padding: 12px 4px;
}
.xeon-palette--collapsed .xeon-palette-header-icon {
  font-size: 1.75rem;
}
.xeon-palette--collapsed .xeon-palette-item {
  justify-content: center;
  padding: 10px 4px;
}
.xeon-palette--collapsed .xeon-palette-item-body {
  display: none;
}
.xeon-palette--collapsed .xeon-palette-toggle {
  padding: 6px;
  border-radius: var(--xeon-radius-sm, 8px);
}
.xeon-palette--collapsed .xeon-palette-toggle:hover {
  background: var(--xeon-bg-tertiary, #f1f5f9);
}

.xeon-palette-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 8px;
  font-size: 1rem;
  line-height: 1;
  border: none;
  background: transparent;
  color: var(--xeon-text-muted, #64748b);
  cursor: pointer;
  border-radius: var(--xeon-radius-sm, 8px);
}
.xeon-palette-toggle:hover {
  background: var(--xeon-bg-tertiary, #f1f5f9);
}

/* Mobile: slide-in overlay */
@media (max-width: ${MOBILE_BREAKPOINT}px) {
  .xeon-palette:not(.xeon-palette--collapsed) {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: 280px;
    z-index: 50;
    box-shadow: var(--xeon-shadow-xl, 0 20px 25px -5px rgb(0 0 0 / 0.1));
  }
}

.xeon-palette-backdrop {
  position: fixed;
  inset: 0;
  z-index: 49;
  background: rgba(15, 23, 42, 0.35);
  backdrop-filter: blur(2px);
}
`;

  document.head.appendChild(style);
}

/**
 * Notify the core store that a component was added to the canvas.
 * Supports several store shapes so the palette works with any core.
 */
function addComponentToStore(store, component) {
  if (!store) return null;

  const compType = component.type || component.name || 'Container';
  const defaultProps = component.defaultProps || component.props || {};
  const payload = {
    type: compType,
    props: { ...defaultProps },
    parentId: null,
  };

  if (typeof store.addComponent === 'function') {
    store.addComponent(payload);
  } else if (typeof store.dispatch === 'function') {
    store.dispatch('ADD_COMPONENT', payload);
  } else if (typeof store.add === 'function') {
    store.add(payload);
  }

  if (typeof store.onComponentAdded === 'function') {
    store.onComponentAdded(payload);
  }

  return payload;
}

/**
 * Create the Component Palette panel.
 * @param {object} [store] — core store (optional)
 * @param {object[]} [registry] — component metadata entries
 * @returns {HTMLElement} the palette sidebar element
 */
export function createPalette(store, registry = []) {
  ensureStyles();

  const components = Array.isArray(registry)
    ? registry
    : (registry && typeof registry.getAll === 'function' ? registry.getAll() : []);
  const isMobile = () => window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches;

  const state = {
    query: '',
    activeCategory: null, // null => "All"
    collapsed: isMobile(),
  };

  let backdrop = null;

  // ── Sub-elements (created once; only their children are swapped) ──
  const header = h('div', { className: 'xeon-palette-header' }, [
    h('div', { className: 'xeon-palette-header-icon' }, '🧩'),
    h('div', { className: 'xeon-palette-title' }, 'Components'),
    h('button', {
      className: 'xeon-palette-toggle',
      'aria-label': state.collapsed ? 'Expand palette' : 'Collapse palette',
      onclick: toggleCollapsed,
    }, state.collapsed ? '▸' : '◂'),
  ]);

  const search = h('input', {
    className: 'xeon-palette-search',
    type: 'text',
    placeholder: 'Search components...',
    oninput: (e) => {
      state.query = e.target.value;
      renderList();
    },
  });

  const tabsContainer = h('div', { className: 'xeon-palette-tabs' });
  const listContainer = h('div', { className: 'xeon-palette-list' });

  const panel = h('div', {
    className: classes('xeon-palette', state.collapsed ? 'xeon-palette--collapsed' : null),
    style: { width: state.collapsed ? '56px' : '280px' },
  }, [header, search, tabsContainer, listContainer]);

  // ── Renderers ──
  function renderTabs() {
    tabsContainer.replaceChildren(
      ...PALETTE_CATEGORIES.map((cat) => {
        const active = state.activeCategory === cat.id;
        return h('button', {
          className: classes('xeon-palette-tab', active && 'xeon-palette-tab--active'),
          role: 'tab',
          'aria-pressed': String(active),
          onclick: () => {
            state.activeCategory = active ? null : cat.id;
            renderTabs();
            renderList();
          },
        }, [cat.icon, ' ', cat.label]);
      })
    );
  }

  function emptyState() {
    return h('div', { className: 'xeon-palette-empty' }, [
      h('div', { className: 'xeon-palette-empty-icon' }, state.query ? '🔍' : '📭'),
      h('div', { className: 'xeon-palette-empty-title' },
        state.query ? 'No matching components' : 'No components registered'),
      h('div', { className: 'xeon-palette-empty-desc' },
        state.query ? 'Try a different keyword or clear the search.'
          : 'Register components in the palette registry to see them here.'),
    ]);
  }

  function renderList() {
    const q = state.query.toLowerCase();
    const cat = state.activeCategory;

    const filtered = components.filter((comp) => {
      const text = `${comp.name || ''} ${comp.category || ''} ${comp.type || ''}`.toLowerCase();
      const compCat = String(comp.category || '').toLowerCase();
      return (!q || text.includes(q)) && (!cat || compCat === cat);
    });

    listContainer.replaceChildren();
    if (filtered.length === 0) {
      listContainer.appendChild(emptyState());
    } else {
      for (const comp of filtered) {
        listContainer.appendChild(
          createPaletteItem(comp, handleItemDragStart, handleItemClick)
        );
      }
    }
  }

  // ── Events ──
  function handleItemDragStart(component, e) {
    // Drag data (application/xeon-component) is set by the card itself.
    // This hook lets the palette observe drags for canvas integration.
  }

  function handleItemClick(component) {
    addComponentToStore(store, component);
  }

  function ensureBackdrop() {
    if (backdrop) return;
    backdrop = h('div', {
      className: 'xeon-palette-backdrop',
      style: {
        position: 'fixed',
        inset: '0',
        zIndex: '49',
        background: 'rgba(15, 23, 42, 0.35)',
      },
      onclick: toggleCollapsed,
    });
    document.body.appendChild(backdrop);
  }

  function removeBackdrop() {
    if (backdrop) {
      backdrop.remove();
      backdrop = null;
    }
  }

  function toggleCollapsed() {
    state.collapsed = !state.collapsed;
    applyCollapsed();
  }

  function applyCollapsed() {
    panel.classList.toggle('xeon-palette--collapsed', state.collapsed);
    panel.style.width = state.collapsed ? '56px' : '280px';

    const toggle = header.querySelector('.xeon-palette-toggle');
    if (toggle) {
      toggle.setAttribute('aria-label', state.collapsed ? 'Expand palette' : 'Collapse palette');
      toggle.textContent = state.collapsed ? '▸' : '◂';
    }

    if (isMobile()) {
      if (state.collapsed) removeBackdrop();
      else ensureBackdrop();
    } else {
      removeBackdrop();
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && isMobile() && !state.collapsed) {
      toggleCollapsed();
    }
  }

  // ── Init ──
  renderTabs();
  renderList();
  applyCollapsed();

  const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
  mq.addEventListener('change', () => {
    const wanted = mq.matches;
    if (wanted !== state.collapsed) {
      state.collapsed = wanted;
      applyCollapsed();
    }
    if (!wanted) removeBackdrop();
  });

  document.addEventListener('keydown', onKeyDown);

  return panel;
}

export default { createPalette };
