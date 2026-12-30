/**
 * @xeon/ui — Navigation components
 *
 * Vanilla JavaScript navigation primitives that return DOM elements.
 */

import { h } from '@xeon/runtime';
import { normalizeChildren, classes, mergeStyle } from './_utils.js';

/**
 * Navbar — top navigation bar
 * Props: ariaLabel, class, className, style, children
 */
function Navbar(props) {
  const p = props || {};
  const { ariaLabel = 'Primary navigation', 'aria-label': ariaLabelAttr, style, children } = p;
  return h('nav', {
    'aria-label': ariaLabelAttr || ariaLabel,
    className: classes('navbar', p),
    style: mergeStyle(null, style),
  }, ...normalizeChildren(children));
}

/**
 * Sidebar — side navigation drawer
 * Props: open, placement, ariaLabel, class, className, style, children
 */
function Sidebar(props) {
  const p = props || {};
  const { open = true, placement = 'left', ariaLabel = 'Sidebar navigation', style, children } = p;
  if (!open) return null;
  return h('aside', {
    'aria-label': ariaLabel,
    className: classes(`sidebar sidebar--${placement}`, p),
    style: mergeStyle(null, style),
  }, ...normalizeChildren(children));
}

/**
 * Tabs — accessible tab navigation
 * Props: tabs, active, onChange, onchange, class, className, style
 */
function Tabs(props) {
  const p = props || {};
  const { tabs = [], active = 0, onChange, onchange, style } = p;
  const changeHandler = onChange || onchange;
  const items = tabs.map((tab, i) => {
    const label = typeof tab === 'string' ? tab : tab.label;
    const isActive = i === active;
    return h('button', {
      type: 'button',
      role: 'tab',
      'aria-selected': String(isActive),
      className: `tab${isActive ? ' tab--active' : ''}`,
      onclick: () => changeHandler && changeHandler(i),
    }, label);
  });
  return h('div', {
    className: classes('tabs', p),
    style: mergeStyle(null, style),
  }, h('div', { role: 'tablist', className: 'tab-list' }, ...items));
}

/**
 * Breadcrumb — accessible breadcrumb trail
 * Props: items, separator, class, className, style
 */
function Breadcrumb(props) {
  const p = props || {};
  const { items = [], separator = '/', style } = p;
  const nodes = [];
  items.forEach((item, i) => {
    if (i > 0) {
      nodes.push(h('span', { className: 'breadcrumb-separator', 'aria-hidden': 'true' }, separator));
    }
    const isLast = i === items.length - 1;
    if (typeof item === 'object' && item !== null && item.href && !isLast) {
      nodes.push(h('a', { href: item.href, className: 'breadcrumb-item' }, item.label));
    } else {
      const label = typeof item === 'object' && item !== null ? item.label : item;
      nodes.push(h('span', {
        className: `breadcrumb-item${isLast ? ' breadcrumb-item--current' : ''}`,
        'aria-current': isLast ? 'page' : undefined,
      }, label));
    }
  });
  return h('nav', {
    className: classes('breadcrumb', p),
    style: mergeStyle(null, style),
    'aria-label': 'Breadcrumb',
  }, ...nodes);
}

/**
 * Pagination — accessible pagination controls
 * Props: page, total, onChange, onchange, class, className, style
 */
function Pagination(props) {
  const p = props || {};
  const { page = 1, total = 1, onChange, onchange, style } = p;
  const changeHandler = onChange || onchange;
  const buttons = [];
  for (let i = 1; i <= total; i++) {
    const isActive = i === page;
    buttons.push(h('button', {
      type: 'button',
      className: `page${isActive ? ' page--active' : ''}`,
      'aria-current': isActive ? 'page' : undefined,
      'aria-label': `Page ${i}`,
      onclick: () => changeHandler && changeHandler(i),
    }, String(i)));
  }
  return h('nav', {
    'aria-label': 'Pagination',
    className: classes('pagination', p),
    style: mergeStyle(null, style),
  }, ...buttons);
}

/**
 * Link — anchor link
 * Props: href, target, rel, onClick, onclick, class, className, style, children
 */
function Link(props) {
  const p = props || {};
  const { href, target, rel, onClick, onclick, style, children } = p;
  const computedRel = rel || (target === '_blank' ? 'noopener noreferrer' : undefined);
  return h('a', {
    href,
    target: target || undefined,
    rel: computedRel,
    onclick: onClick || onclick || undefined,
    className: classes('link', p),
    style: mergeStyle(null, style),
  }, ...normalizeChildren(children));
}

/**
 * Menu — list menu
 * Props: items, class, className, style
 */
function Menu(props) {
  const p = props || {};
  const { items = [], style } = p;
  const nodes = items.map((item) =>
    h('li', null,
      h('a', {
        href: item.href || '#',
        className: 'menu-item',
        onclick: item.onClick || item.onclick || item.action || undefined,
      }, item.label)
    )
  );
  return h('ul', {
    role: 'menu',
    className: classes('menu', p),
    style: mergeStyle(null, style),
  }, ...nodes);
}

export { Navbar, Sidebar, Tabs, Breadcrumb, Pagination, Link, Menu };
export default { Navbar, Sidebar, Tabs, Breadcrumb, Pagination, Link, Menu };
