/**
 * @xeon/ui — Display components
 *
 * Vanilla JavaScript display primitives that return DOM elements.
 */

import { h } from '@xeon/runtime';
import { normalizeChildren, classes, variantClass, mergeStyle } from './_utils.js';

/**
 * Card — bordered/surface container
 * Props: variant, padding, class, className, style, children
 */
function Card(props) {
  const p = props || {};
  const { variant = 'filled', padding, style, children } = p;
  const styleObj = {};
  if (padding) styleObj.padding = padding;
  return h('div', {
    className: classes(`card ${variantClass(variant, 'card')}`, p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Badge — small status label
 * Props: variant, size, class, className, style, children
 */
function Badge(props) {
  const p = props || {};
  const { variant = 'secondary', size = 'sm', style, children } = p;
  return h('span', {
    className: classes(`badge ${variantClass(variant, 'badge')} badge--${size}`, p),
    style: mergeStyle(null, style),
  }, ...normalizeChildren(children));
}

/**
 * Avatar — circular user avatar
 * Props: src, alt, fallback, size, class, className, style
 */
function Avatar(props) {
  const p = props || {};
  const { src, alt, fallback, size = 'md', style } = p;
  if (src) {
    return h('img', {
      src,
      alt: alt || '',
      className: classes(`avatar avatar--${size}`, p),
      style: mergeStyle(null, style),
    });
  }
  const label = fallback || alt || '?';
  return h('div', {
    role: 'img',
    'aria-label': alt || fallback || 'Avatar',
    className: classes(`avatar avatar--${size} avatar--placeholder`, p),
    style: mergeStyle(null, style),
  }, label);
}

/**
 * Image — image element
 * Props: src, alt, width, height, loading, class, className, style
 */
function Image(props) {
  const p = props || {};
  const { src, alt, width, height, loading = 'lazy', style } = p;
  return h('img', {
    src,
    alt: alt || '',
    width,
    height,
    loading,
    className: classes('image', p),
    style: mergeStyle(null, style),
  });
}

/**
 * List — ordered or unordered list
 * Props: items, ordered, class, className, style, children
 */
function List(props) {
  const p = props || {};
  const { items = [], ordered = false, style, children } = p;
  const Tag = ordered ? 'ol' : 'ul';
  const nodes = items.length > 0
    ? items.map((item) => h('li', null, item))
    : normalizeChildren(children);
  return h(Tag, {
    className: classes('list', p),
    style: mergeStyle(null, style),
  }, ...nodes);
}

/**
 * Table — accessible data table with responsive wrapper
 * Props: columns, rows, caption, class, className, style
 */
function Table(props) {
  const p = props || {};
  const { columns = [], rows = [], caption, style } = p;
  const head = h('thead', null,
    h('tr', null, ...columns.map((col) => h('th', { scope: 'col' }, col)))
  );
  const body = h('tbody', null, ...rows.map((row) =>
    h('tr', null, ...row.map((cell) => h('td', null, cell)))
  ));
  return h('div', { className: classes('table-wrapper', p), style: mergeStyle(null, style) },
    h('table', { className: 'table' },
      caption ? h('caption', null, caption) : null,
      head,
      body
    )
  );
}

/**
 * Skeleton — loading placeholder
 * Props: width, height, variant, class, className, style
 */
function Skeleton(props) {
  const p = props || {};
  const { width = '100%', height = '1rem', variant = 'text', style } = p;
  return h('div', {
    'aria-hidden': 'true',
    className: classes(`skeleton skeleton--${variant}`, p),
    style: mergeStyle({ width, height }, style),
  });
}

/**
 * Accordion — collapsible disclosure list
 * Props: items ([{ title, content, open }]), allowMultiple, class, className, style, children
 */
function Accordion(props) {
  const p = props || {};
  const { items = [], allowMultiple = false, style, children } = p;
  const nameAttr = !allowMultiple ? `xeon-acc-${Math.random().toString(36).slice(2, 8)}` : undefined;
  const nodes = items.length > 0
    ? items.map((item) =>
        h('details', {
          className: 'accordion-item',
          open: item.open || undefined,
          name: nameAttr,
        },
          h('summary', { className: 'accordion-trigger' }, item.title || ''),
          h('div', { className: 'accordion-content' }, ...normalizeChildren(item.content))
        )
      )
    : normalizeChildren(children);
  return h('div', {
    className: classes('accordion', p),
    style: mergeStyle(null, style),
  }, ...nodes);
}

/**
 * Carousel — accessible horizontal slide carousel with prev/next controls
 * Props: items, showControls, showIndicators, ariaLabel, class, className, style, children
 */
function Carousel(props) {
  const p = props || {};
  const {
    items = [], showControls = true, showIndicators = true,
    ariaLabel = 'Carousel', style, children,
  } = p;
  const slides = items.length > 0 ? items : normalizeChildren(children);
  let activeIndex = 0;

  const track = h('div', { className: 'carousel-track' },
    ...slides.map((slide, idx) =>
      h('div', {
        className: 'carousel-slide',
        role: 'group',
        'aria-roledescription': 'slide',
        'aria-label': `${idx + 1} of ${slides.length}`,
      }, slide)
    )
  );

  const dots = showIndicators && slides.length > 1
    ? slides.map((_, idx) =>
        h('button', {
          type: 'button',
          className: `carousel-dot${idx === 0 ? ' carousel-dot--active' : ''}`,
          'aria-label': `Go to slide ${idx + 1}`,
          'aria-current': idx === 0 ? 'true' : undefined,
          onclick: () => goTo(idx),
        })
      )
    : [];

  function goTo(index) {
    if (slides.length === 0) return;
    activeIndex = (index + slides.length) % slides.length;
    if (track && track.style) {
      track.style.transform = `translateX(-${activeIndex * 100}%)`;
    }
    dots.forEach((dot, i) => {
      if (!dot || !dot.classList) return;
      dot.classList.toggle('carousel-dot--active', i === activeIndex);
      if (i === activeIndex) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  return h('div', {
    role: 'region',
    'aria-roledescription': 'carousel',
    'aria-label': ariaLabel,
    className: classes('carousel', p),
    style: mergeStyle(null, style),
  },
    h('div', { className: 'carousel-viewport' }, track),
    showControls && slides.length > 1
      ? h('div', { className: 'carousel-controls' },
          h('button', {
            type: 'button',
            className: 'carousel-btn carousel-btn--prev',
            'aria-label': 'Previous slide',
            onclick: () => goTo(activeIndex - 1),
          }, '‹'),
          h('button', {
            type: 'button',
            className: 'carousel-btn carousel-btn--next',
            'aria-label': 'Next slide',
            onclick: () => goTo(activeIndex + 1),
          }, '›')
        )
      : null,
    dots.length > 0 ? h('div', { className: 'carousel-indicators' }, ...dots) : null
  );
}

export { Card, Badge, Avatar, Image, List, Table, Skeleton, Accordion, Carousel };
export default { Card, Badge, Avatar, Image, List, Table, Skeleton, Accordion, Carousel };
