/**
 * @xeon/studio — Canvas Renderer
 *
 * Renders the studio component tree onto the canvas DOM using @xeon/ui
 * components and the Xeon runtime h() function. Handles click-to-select,
 * drag-to-move, and visual selection highlighting.
 */

import { h } from '@xeon/runtime';
import * as ui from '@xeon/ui';

/**
 * Build a render context mapping component type names to @xeon/ui
 * component functions.
 */
function buildComponentMap() {
  const map = {};
  for (const [name, Comp] of Object.entries(ui)) {
    if (typeof Comp === 'function') {
      map[name] = Comp;
    }
  }
  return map;
}

/**
 * Coerce JSON-like array/object props safely if edited as strings so
 * @xeon/ui components that call .map()/.forEach() never crash.
 */
const ARRAY_PROPS = new Set(['options', 'items', 'columns', 'rows', 'tabs']);

function sanitizeProps(rawProps) {
  const props = { ...(rawProps || {}) };
  for (const key of ARRAY_PROPS) {
    if (typeof props[key] === 'string') {
      try {
        const parsed = JSON.parse(props[key]);
        props[key] = Array.isArray(parsed) ? parsed : [];
      } catch {
        props[key] = [];
      }
    }
  }
  // Never pass an uncompiled string expression as a DOM event handler on canvas
  if (typeof props.action === 'string') {
    delete props.action;
  }
  if (typeof props.onClose === 'string') {
    delete props.onClose;
  }
  if (typeof props.onChange === 'string') {
    delete props.onChange;
  }
  if (typeof props.onSubmit === 'string') {
    delete props.onSubmit;
  }
  return props;
}

/**
 * Render a single component node into a DOM element with selection and drag-move.
 */
function renderNode(node, compMap, onSelect, selectedId, onMove) {
  if (!node) return null;

  const Component = compMap[node.type];
  if (!Component) {
    return h('div', {
      className: 'studio-unknown',
      style: { border: '1px dashed #94a3b8', padding: '0.5rem', color: '#64748b' },
    }, `Unknown component: ${node.type || '?'}`);
  }

  const isSelected = node.id === selectedId;

  const renderedChildren = (node.children || [])
    .map((child) => renderNode(child, compMap, onSelect, selectedId, onMove))
    .filter(Boolean);

  const compProps = sanitizeProps(node.props);
  const textValue = node.text !== undefined && node.text !== null
    ? node.text
    : compProps.text;
  delete compProps.text;

  const children = [];
  if (textValue !== undefined && textValue !== null && textValue !== '') {
    children.push(String(textValue));
  }
  children.push(...renderedChildren);
  compProps.children = children;

  const baseStyle = compProps.style && typeof compProps.style === 'object'
    ? { ...compProps.style }
    : {};

  // Apply canvas position offset if non-zero
  if (compProps.x || compProps.y) {
    baseStyle.transform = `translate(${Number(compProps.x) || 0}px, ${Number(compProps.y) || 0}px)`;
  }

  if (isSelected) {
    baseStyle.outline = '2px solid #6366f1';
    baseStyle.outlineOffset = '2px';
    baseStyle.boxShadow = '0 0 0 1px #6366f1';
  }

  compProps.style = baseStyle;

  const el = Component(compProps);
  if (!(el instanceof Node)) return null;

  el.dataset.nodeId = node.id || '';

  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onSelect) onSelect(node.id);
  });

  const onMouseDown = (ev) => {
    if (ev.button !== 0) return;
    ev.stopPropagation();
    const startX = ev.clientX;
    const startY = ev.clientY;
    const baseX = Number(node.props && node.props.x) || 0;
    const baseY = Number(node.props && node.props.y) || 0;
    let moved = false;

    const onMouseMove = (moveEv) => {
      const dx = moveEv.clientX - startX;
      const dy = moveEv.clientY - startY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        moved = true;
        el.style.transform = `translate(${baseX + dx}px, ${baseY + dy}px)`;
      }
    };

    const onMouseUp = (upEv) => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      if (moved && onMove) {
        const dx = upEv.clientX - startX;
        const dy = upEv.clientY - startY;
        onMove(node.id, dx, dy);
      }
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  el.addEventListener('mousedown', onMouseDown);

  return el;
}

/**
 * Render the full component tree into a container element.
 */
export function renderCanvas(tree, container, options = {}) {
  const { onSelect, onMove, selectedId = null } = options;
  const compMap = buildComponentMap();
  const roots = Array.isArray(tree) ? tree.filter(Boolean) : (tree ? [tree] : []);

  container.innerHTML = '';

  if (roots.length === 0) {
    container.appendChild(
      h('div', { className: 'empty-state' }, [
        h('h3', null, 'Canvas is empty'),
        h('p', null, 'Click or drag a component from the left palette, or use the quick-add buttons above.'),
      ])
    );
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const root of roots) {
    const el = renderNode(root, compMap, onSelect, selectedId, onMove);
    if (el) fragment.appendChild(el);
  }
  container.appendChild(fragment);
}

export default { renderCanvas };
