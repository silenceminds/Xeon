/**
 * @xeon/ui — Typography components
 *
 * Vanilla JavaScript typography primitives that return DOM elements.
 */

import { h } from '@xeon/runtime';
import { normalizeChildren, classes, resolveColor, mergeStyle } from './_utils.js';

const SIZE_MAP = {
  xs: '0.75rem',
  sm: '0.875rem',
  base: '1rem',
  md: '1rem',
  lg: '1.125rem',
  xl: '1.25rem',
  '2xl': '1.5rem',
  '3xl': '1.875rem',
  '4xl': '2.25rem',
};

const VALID_HEADING_LEVELS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

function buildTypographyStyle(size, weight, color, align) {
  const styleObj = {};
  if (size && SIZE_MAP[size]) styleObj.fontSize = SIZE_MAP[size];
  if (weight) styleObj.fontWeight = weight;
  const resolved = resolveColor(color);
  if (resolved) styleObj.color = resolved;
  if (align) styleObj.textAlign = align;
  return styleObj;
}

/**
 * Text — typography primitive
 * Props: size, weight, color, align, class, className, style, children
 */
function Text(props) {
  const p = props || {};
  const { size, weight, color, align, style, children } = p;
  const styleObj = buildTypographyStyle(size, weight, color, align);
  return h('p', {
    className: classes('text', p, size ? `text--${size}` : ''),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Heading — semantic heading
 * Props: level ("h1"-"h6"), size, weight, color, align, class, className, style, children
 */
function Heading(props) {
  const p = props || {};
  const { level = 'h1', size, weight, color, align, style, children } = p;
  const tag = VALID_HEADING_LEVELS.includes(String(level).toLowerCase())
    ? String(level).toLowerCase()
    : `h${level}`.match(/^h[1-6]$/)
      ? `h${level}`
      : 'h1';
  const styleObj = buildTypographyStyle(size, weight, color, align);
  return h(tag, {
    className: classes(`heading heading--${tag}`, p, size ? `text--${size}` : ''),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Paragraph — semantic paragraph
 * Props: size, weight, color, align, class, className, style, children
 */
function Paragraph(props) {
  const p = props || {};
  const { size, weight, color, align, style, children } = p;
  const styleObj = buildTypographyStyle(size, weight, color, align);
  return h('p', {
    className: classes('paragraph text', p, size ? `text--${size}` : ''),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Label — semantic form label
 * Props: htmlFor, for, size, weight, color, class, className, style, children
 */
function Label(props) {
  const p = props || {};
  const { htmlFor, for: forAttr, size = 'sm', weight, color, style, children } = p;
  const styleObj = buildTypographyStyle(size, weight, color);
  return h('label', {
    for: htmlFor || forAttr || undefined,
    className: classes('label', p, size ? `label--${size}` : ''),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Caption — small caption text
 * Props: size, weight, color, align, class, className, style, children
 */
function Caption(props) {
  const p = props || {};
  const { size = 'xs', weight, color = 'text-muted', align, style, children } = p;
  const styleObj = buildTypographyStyle(size, weight, color, align);
  return h('small', {
    className: classes('caption', p, size ? `caption--${size}` : ''),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

export { Text, Heading, Paragraph, Label, Caption };
export default { Text, Heading, Paragraph, Label, Caption };
