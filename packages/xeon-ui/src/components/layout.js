/**
 * @xeon/ui — Layout components
 *
 * Vanilla JavaScript layout primitives that return DOM elements.
 */

import { h } from '@xeon/runtime';
import { normalizeChildren, classes, variantClass, mergeStyle } from './_utils.js';

/**
 * Container — flex/grid/stack/block layout container
 * Props: layout, gap, padding, columns, align, justify, maxWidth, class, className, style, children
 */
function Container(props) {
  const p = props || {};
  const { layout = 'flex', gap, padding, columns, align, justify, maxWidth, style, children } = p;
  const styleObj = {};
  if (gap) styleObj.gap = gap;
  if (padding) styleObj.padding = padding;
  if (columns) styleObj.gridTemplateColumns = columns;
  if (align) styleObj.alignItems = align;
  if (justify) styleObj.justifyContent = justify;
  if (maxWidth) styleObj.maxWidth = maxWidth;
  return h('div', {
    className: classes(`container layout-${layout}`, p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Stack — vertical stack layout
 * Props: gap, padding, align, justify, class, className, style, children
 */
function Stack(props) {
  const p = props || {};
  const { gap, padding, align, justify, style, children } = p;
  const styleObj = {};
  if (gap) styleObj.gap = gap;
  if (padding) styleObj.padding = padding;
  if (align) styleObj.alignItems = align;
  if (justify) styleObj.justifyContent = justify;
  return h('div', {
    className: classes('stack', p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Grid — CSS grid layout
 * Props: gap, columns, padding, align, justify, class, className, style, children
 */
function Grid(props) {
  const p = props || {};
  const { gap, columns, padding, align, justify, style, children } = p;
  const styleObj = {};
  if (gap) styleObj.gap = gap;
  if (columns) styleObj.gridTemplateColumns = columns;
  if (padding) styleObj.padding = padding;
  if (align) styleObj.alignItems = align;
  if (justify) styleObj.justifyContent = justify;
  return h('div', {
    className: classes('grid', p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Flex — flexbox layout
 * Props: gap, align, justify, direction, wrap, padding, class, className, style, children
 */
function Flex(props) {
  const p = props || {};
  const { gap, align, justify, direction, wrap, padding, style, children } = p;
  const styleObj = {};
  if (gap) styleObj.gap = gap;
  if (align) styleObj.alignItems = align;
  if (justify) styleObj.justifyContent = justify;
  if (direction) styleObj.flexDirection = direction;
  if (wrap) styleObj.flexWrap = wrap === true ? 'wrap' : wrap;
  if (padding) styleObj.padding = padding;
  return h('div', {
    className: classes('flex', p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Section — semantic page section
 * Props: padding, gap, class, className, style, children
 */
function Section(props) {
  const p = props || {};
  const { padding, gap, style, children } = p;
  const styleObj = {};
  if (padding) styleObj.padding = padding;
  if (gap) styleObj.gap = gap;
  return h('section', {
    className: classes('section', p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

/**
 * Divider — thematic rule
 * Props: variant, orientation, class, className, style
 */
function Divider(props) {
  const p = props || {};
  const { variant = 'secondary', orientation = 'horizontal', style } = p;
  return h('hr', {
    role: 'separator',
    'aria-orientation': orientation,
    className: classes(`divider ${variantClass(variant, 'divider')} divider--${orientation}`, p),
    style: mergeStyle(null, style),
  });
}

/**
 * Spacer — empty space
 * Props: height, width, size, class, className, style
 */
function Spacer(props) {
  const p = props || {};
  const { height, width, size, style } = p;
  const hVal = height || (size && !width ? size : undefined);
  const wVal = width || undefined;
  const styleObj = {
    display: hVal && !wVal ? 'block' : 'inline-block',
  };
  if (hVal) styleObj.height = hVal;
  if (wVal) styleObj.width = wVal;
  if (!hVal && !wVal) styleObj.flex = '1 1 auto';
  return h('div', {
    'aria-hidden': 'true',
    className: classes('spacer', p),
    style: mergeStyle(styleObj, style),
  });
}

/**
 * Box — generic block box
 * Props: padding, margin, class, className, style, children
 */
function Box(props) {
  const p = props || {};
  const { padding, margin, style, children } = p;
  const styleObj = {};
  if (padding) styleObj.padding = padding;
  if (margin) styleObj.margin = margin;
  return h('div', {
    className: classes('box', p),
    style: mergeStyle(styleObj, style),
  }, ...normalizeChildren(children));
}

export { Container, Stack, Grid, Flex, Section, Divider, Spacer, Box };
export default { Container, Stack, Grid, Flex, Section, Divider, Spacer, Box };
