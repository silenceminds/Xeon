/**
 * @xeon/ui — Overlay components
 *
 * Vanilla JavaScript overlay primitives that return DOM elements.
 */

import { h } from '@xeon/runtime';
import { normalizeChildren, classes, variantClass, mergeStyle, attachEscapeKey } from './_utils.js';

/**
 * Modal — accessible modal dialog with backdrop
 * Props: open, onClose, onclose, title, class, className, style, children
 */
function Modal(props) {
  const p = props || {};
  const { open = true, onClose, onclose, title, style, children } = p;
  if (!open) return null;
  const closeHandler = onClose || onclose;
  const titleId = title ? `xeon-modal-title-${Math.random().toString(36).slice(2, 8)}` : undefined;
  const el = h('div', {
    className: classes('modal', p),
    style: mergeStyle(null, style),
  },
    h('div', {
      className: 'modal-backdrop',
      onclick: closeHandler || undefined,
    }),
    h('div', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': titleId || undefined,
      className: 'modal-content',
      onclick: (e) => e && e.stopPropagation && e.stopPropagation(),
    },
      (title || closeHandler)
        ? h('div', { className: 'modal-header' },
            title ? h('h2', { id: titleId, className: 'modal-title' }, title) : h('span', null),
            closeHandler
              ? h('button', {
                  type: 'button',
                  className: 'modal-close',
                  'aria-label': 'Close',
                  onclick: closeHandler,
                }, '×')
              : null
          )
        : null,
      h('div', { className: 'modal-body' }, ...normalizeChildren(children))
    )
  );
  return attachEscapeKey(el, closeHandler);
}

/**
 * Dialog — accessible dialog with optional title and close button
 * Props: open, onClose, onclose, title, class, className, style, children
 */
function Dialog(props) {
  const p = props || {};
  const { open = true, onClose, onclose, title, style, children } = p;
  if (!open) return null;
  const closeHandler = onClose || onclose;
  const titleId = title ? `xeon-dialog-title-${Math.random().toString(36).slice(2, 8)}` : undefined;
  const el = h('div', {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': titleId || undefined,
    className: classes('dialog', p),
    style: mergeStyle(null, style),
  },
    (title || closeHandler)
      ? h('div', { className: 'dialog-header' },
          title ? h('div', { id: titleId, className: 'dialog-title' }, title) : h('span', null),
          closeHandler
            ? h('button', {
                type: 'button',
                className: 'dialog-close',
                'aria-label': 'Close',
                onclick: closeHandler,
              }, '×')
            : null
        )
      : null,
    h('div', { className: 'dialog-body' }, ...normalizeChildren(children))
  );
  return attachEscapeKey(el, closeHandler);
}

/**
 * Tooltip — accessible tooltip wrapper or standalone label
 * Props: content, position, class, className, style, children
 */
function Tooltip(props) {
  const p = props || {};
  const { content, position = 'top', style, children } = p;
  const kids = normalizeChildren(children);
  if (kids.length === 0) {
    return h('span', {
      role: 'tooltip',
      className: classes(`tooltip tooltip--${position}`, p),
      style: mergeStyle(null, style),
    }, content);
  }
  const tipId = `xeon-tip-${Math.random().toString(36).slice(2, 8)}`;
  return h('span', {
    className: classes(`tooltip-wrapper tooltip--${position}`, p),
    style: mergeStyle(null, style),
  },
    ...kids,
    h('span', {
      id: tipId,
      role: 'tooltip',
      className: 'tooltip',
    }, content)
  );
}

/**
 * Toast — accessible toast notification with optional auto-dismiss duration (ms)
 * Props: message, variant, type, duration, onClose, onclose, class, className, style, children
 */
function Toast(props) {
  const p = props || {};
  const { message, variant, type, duration, onClose, onclose, style, children } = p;
  const resolvedVariant = variant || type || 'info';
  const closeHandler = onClose || onclose;
  const isAssertive = resolvedVariant === 'error' || resolvedVariant === 'danger';
  const el = h('div', {
    role: isAssertive ? 'alert' : 'status',
    'aria-live': isAssertive ? 'assertive' : 'polite',
    className: classes(`toast ${variantClass(resolvedVariant, 'toast')}`, p),
    style: mergeStyle(null, style),
  },
    h('span', { className: 'toast-message' }, message != null ? message : '', ...normalizeChildren(children)),
    closeHandler
      ? h('button', {
          type: 'button',
          className: 'toast-close',
          'aria-label': 'Dismiss',
          onclick: closeHandler,
        }, '×')
      : null
  );
  if (duration && Number(duration) > 0 && typeof setTimeout !== 'undefined') {
    setTimeout(() => {
      if (closeHandler) closeHandler();
      else if (el && el.remove) el.remove();
    }, Number(duration));
  }
  return el;
}

/**
 * Popover — popover container
 * Props: open, content, class, className, style, children
 */
function Popover(props) {
  const p = props || {};
  const { open = true, content, style, children } = p;
  if (!open) return null;
  const kids = normalizeChildren(children);
  return h('div', {
    className: classes('popover', p),
    style: mergeStyle(null, style),
  }, content != null ? content : null, ...kids);
}

/**
 * Drawer — accessible side drawer
 * Props: open, placement, onClose, onclose, title, class, className, style, children
 */
function Drawer(props) {
  const p = props || {};
  const { open = true, placement = 'right', onClose, onclose, title, style, children } = p;
  if (!open) return null;
  const closeHandler = onClose || onclose;
  const el = h('aside', {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': title || 'Drawer',
    className: classes(`drawer drawer--${placement}`, p),
    style: mergeStyle(null, style),
  },
    (title || closeHandler)
      ? h('div', { className: 'drawer-header' },
          title ? h('h2', { className: 'drawer-title' }, title) : h('span', null),
          closeHandler
            ? h('button', {
                type: 'button',
                className: 'drawer-close',
                'aria-label': 'Close',
                onclick: closeHandler,
              }, '×')
            : null
        )
      : null,
    h('div', { className: 'drawer-body' }, ...normalizeChildren(children))
  );
  return attachEscapeKey(el, closeHandler);
}

export { Modal, Dialog, Tooltip, Toast, Popover, Drawer };
export default { Modal, Dialog, Tooltip, Toast, Popover, Drawer };
