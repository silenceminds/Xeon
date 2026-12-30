/**
 * @xeon/studio — Component Registry
 *
 * Metadata registry for all 48 @xeon/ui components, used by the visual
 * designer to render the insert panel and property inspector.
 * Plain JavaScript ES modules. No React, no TypeScript, no build step.
 *
 * Each entry: { name, category, tag, icon, defaultProps, propSchema }
 *   propSchema: { propName: { type, default, options?, label } }
 *   type: 'text' | 'number' | 'color' | 'boolean' | 'select' | 'variant'
 *
 * Categories: layout, typography, forms, display, overlays, navigation, feedback
 */

const CATEGORIES = [
  'layout',
  'typography',
  'forms',
  'display',
  'overlays',
  'navigation',
  'feedback',
];

const registry = new Map();
const byCategory = new Map();
CATEGORIES.forEach((cat) => byCategory.set(cat, []));

// ── Schema helpers ──────────────────────────────────────────────────

function selectType(options, def) {
  return { type: 'select', default: def, options };
}

function bool(def) {
  return { type: 'boolean', default: !!def };
}

function text(def, label) {
  return { type: 'text', default: def || '', label };
}

function number(def, label) {
  return { type: 'number', default: def || 0, label };
}

function color(def) {
  return { type: 'color', default: def || 'primary' };
}

const VARIANT_OPTIONS = ['primary', 'secondary', 'ghost', 'danger', 'elevated', 'outlined', 'filled', 'success', 'warning', 'info'];

function variant(def, options = VARIANT_OPTIONS) {
  return { type: 'variant', default: def || 'primary', options };
}

function jsonProp(def, label) {
  return { type: 'json', default: def, label };
}

function define(name, category, tag, icon, defaultProps = {}, propSchema = {}) {
  const entry = {
    name,
    category,
    tag,
    icon,
    defaultProps: { ...defaultProps },
    propSchema: { ...propSchema },
  };
  registry.set(name, entry);
  byCategory.get(category).push(entry);
  return entry;
}

// ── Layout ──────────────────────────────────────────────────────────

define('Container', 'layout', 'div', '📦',
  { layout: 'flex', gap: '1rem', padding: '1rem' },
  {
    layout: selectType(['flex', 'grid', 'stack', 'block'], 'flex'),
    gap: text('1rem', 'Gap'),
    padding: text('1rem', 'Padding'),
    width: text('', 'Width'),
    height: text('', 'Height'),
  });

define('Stack', 'layout', 'div', '📚',
  { gap: '1rem', align: 'start' },
  {
    gap: text('1rem', 'Gap'),
    align: selectType(['start', 'center', 'end', 'stretch'], 'start'),
    padding: text('', 'Padding'),
  });

define('Grid', 'layout', 'div', '🔲',
  { gap: '1rem', columns: '1fr 1fr' },
  {
    gap: text('1rem', 'Gap'),
    columns: text('1fr 1fr', 'Columns'),
    padding: text('', 'Padding'),
  });

define('Flex', 'layout', 'div', '↔️',
  { gap: '1rem', align: 'center', justify: 'center' },
  {
    gap: text('1rem', 'Gap'),
    align: selectType(['start', 'center', 'end', 'baseline', 'stretch'], 'center'),
    justify: selectType(['start', 'center', 'end', 'between', 'around', 'evenly'], 'center'),
    padding: text('', 'Padding'),
  });

define('Section', 'layout', 'section', '📄',
  { padding: '2rem' },
  {
    padding: text('2rem', 'Padding'),
    width: text('', 'Width'),
    height: text('', 'Height'),
  });

define('Divider', 'layout', 'hr', '➖',
  { variant: 'secondary' },
  {
    variant: variant('secondary', ['primary', 'secondary', 'ghost', 'danger']),
  });

define('Spacer', 'layout', 'div', '⬜',
  { height: '1rem', width: '1rem' },
  {
    height: text('1rem', 'Height'),
    width: text('1rem', 'Width'),
  });

define('Box', 'layout', 'div', '📦',
  { padding: '1rem', margin: '0' },
  {
    padding: text('1rem', 'Padding'),
    margin: text('0', 'Margin'),
    width: text('', 'Width'),
    height: text('', 'Height'),
  });

// ── Typography ──────────────────────────────────────────────────────

define('Text', 'typography', 'p', '🔤',
  { text: 'Text', size: 'base', align: 'left' },
  {
    text: text('Text', 'Text'),
    size: selectType(['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl'], 'base'),
    weight: selectType(['normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'], 'normal'),
    color: text('', 'Color'),
    align: selectType(['left', 'center', 'right', 'justify'], 'left'),
  });

define('Heading', 'typography', 'h1', '🆙',
  { text: 'Heading', level: 'h1', size: '2xl' },
  {
    text: text('Heading', 'Text'),
    level: selectType(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], 'h1'),
    size: selectType(['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl'], '2xl'),
    weight: selectType(['normal', 'bold'], 'normal'),
    color: text('', 'Color'),
    align: selectType(['left', 'center', 'right'], 'left'),
  });

define('Paragraph', 'typography', 'p', '📝',
  { text: 'Paragraph text', size: 'base' },
  {
    text: text('Paragraph text', 'Text'),
    size: selectType(['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl'], 'base'),
    weight: selectType(['normal', 'bold'], 'normal'),
    color: text('', 'Color'),
    align: selectType(['left', 'center', 'right', 'justify'], 'left'),
  });

define('Label', 'typography', 'label', '🏷️',
  { text: 'Label', size: 'sm' },
  {
    text: text('Label', 'Text'),
    size: selectType(['xs', 'sm', 'base', 'lg'], 'sm'),
    weight: selectType(['normal', 'bold'], 'normal'),
    color: text('', 'Color'),
  });

define('Caption', 'typography', 'small', '✍️',
  { text: 'Caption', size: 'xs', color: 'muted' },
  {
    text: text('Caption', 'Text'),
    size: selectType(['xs', 'sm', 'base'], 'xs'),
    weight: selectType(['normal', 'bold'], 'normal'),
    color: text('muted', 'Color'),
    align: selectType(['left', 'center', 'right'], 'left'),
  });

// ── Forms ───────────────────────────────────────────────────────────

define('Input', 'forms', 'input', '✏️',
  { type: 'text', placeholder: '' },
  {
    type: selectType(['text', 'email', 'password', 'number', 'tel', 'url'], 'text'),
    placeholder: text('', 'Placeholder'),
    value: text('', 'Value'),
    disabled: bool(false),
  });

define('Button', 'forms', 'button', '🖱️',
  { text: 'Button', variant: 'primary', size: 'md' },
  {
    text: text('Button', 'Text'),
    variant: variant('primary', ['primary', 'secondary', 'ghost', 'danger']),
    size: selectType(['sm', 'md', 'lg'], 'md'),
    disabled: bool(false),
    action: text('', 'Action'),
  });

define('Checkbox', 'forms', 'label', '☑️',
  { checked: false, label: '' },
  {
    checked: bool(false),
    label: text('', 'Label'),
    disabled: bool(false),
  });

define('Switch', 'forms', 'label', '🔘',
  { checked: false },
  {
    checked: bool(false),
    disabled: bool(false),
  });

define('Select', 'forms', 'select', '📋',
  { options: [{ value: 'a', label: 'Option A' }, { value: 'b', label: 'Option B' }], value: '', placeholder: 'Choose…' },
  {
    options: jsonProp([], 'Options (JSON)'),
    value: text('', 'Value'),
    placeholder: text('', 'Placeholder'),
    disabled: bool(false),
  });

define('Textarea', 'forms', 'textarea', '📄',
  { placeholder: 'Type here…', rows: 4 },
  {
    placeholder: text('', 'Placeholder'),
    rows: number(4, 'Rows'),
    disabled: bool(false),
  });

define('Radio', 'forms', 'div', '🔘',
  { options: [{ value: 'a', label: 'Option A' }, { value: 'b', label: 'Option B' }], value: 'a', name: 'group1' },
  {
    options: jsonProp([], 'Options (JSON)'),
    value: text('', 'Value'),
    name: text('', 'Name'),
  });

define('Form', 'forms', 'form', '📬',
  {},
  {
    action: text('', 'On Submit'),
  });

// ── Display ─────────────────────────────────────────────────────────

define('Card', 'display', 'div', '🃏',
  { text: 'Card content', variant: 'filled', padding: '1rem' },
  {
    text: text('Card content', 'Text'),
    variant: variant('filled', ['filled', 'elevated', 'outlined']),
    padding: text('1rem', 'Padding'),
  });

define('Badge', 'display', 'span', '🏷️',
  { text: 'Badge', variant: 'secondary', size: 'sm' },
  {
    text: text('Badge', 'Text'),
    variant: variant('secondary', ['primary', 'secondary', 'success', 'warning', 'danger', 'info']),
    size: selectType(['sm', 'md', 'lg'], 'sm'),
  });

define('Avatar', 'display', 'img', '👤',
  { src: '', alt: '', size: 'md' },
  {
    src: text('', 'Image URL'),
    alt: text('', 'Alt text'),
    size: selectType(['sm', 'md', 'lg', 'xl'], 'md'),
  });

define('Image', 'display', 'img', '🖼️',
  { src: '', alt: '', width: '100%', height: 'auto' },
  {
    src: text('', 'Image URL'),
    alt: text('', 'Alt text'),
    width: text('100%', 'Width'),
    height: text('auto', 'Height'),
  });

define('List', 'display', 'ul', '📋',
  { ordered: false, items: ['Item 1', 'Item 2', 'Item 3'] },
  {
    ordered: bool(false),
    items: jsonProp([], 'Items (JSON)'),
  });

define('Table', 'display', 'table', '📊',
  { columns: ['Col 1', 'Col 2'], rows: [['A', 'B'], ['C', 'D']] },
  {
    columns: jsonProp([], 'Columns (JSON)'),
    rows: jsonProp([], 'Rows (JSON)'),
  });

define('Skeleton', 'display', 'div', '🦴',
  { width: '100%', height: '1rem' },
  {
    width: text('100%', 'Width'),
    height: text('1rem', 'Height'),
  });

// ── Overlays ────────────────────────────────────────────────────────

define('Modal', 'overlays', 'div', '🪟',
  { open: true },
  {
    open: bool(true),
  });

define('Dialog', 'overlays', 'div', '💬',
  { open: true, title: '' },
  {
    open: bool(true),
    title: text('', 'Title'),
  });

define('Tooltip', 'overlays', 'span', '💡',
  { content: '' },
  {
    content: text('', 'Content'),
  });

define('Toast', 'overlays', 'div', '🍞',
  { message: 'Toast notification', variant: 'info', duration: 3000 },
  {
    message: text('', 'Message'),
    variant: selectType(['info', 'success', 'warning', 'danger'], 'info'),
    duration: number(3000, 'Duration (ms)'),
  });

define('Popover', 'overlays', 'div', '🫣',
  { open: true, content: 'Popover content' },
  {
    open: bool(true),
    content: text('', 'Content'),
  });

define('Drawer', 'overlays', 'aside', '📂',
  { text: 'Drawer', open: true, placement: 'right' },
  {
    text: text('Drawer', 'Text'),
    open: bool(true),
    placement: selectType(['left', 'right', 'top', 'bottom'], 'right'),
  });

// ── Navigation ──────────────────────────────────────────────────────

define('Navbar', 'navigation', 'nav', '🧭',
  { text: 'Navbar' },
  {
    text: text('Navbar', 'Text'),
  });

define('Sidebar', 'navigation', 'aside', '📑',
  { text: 'Sidebar', open: true, placement: 'left' },
  {
    text: text('Sidebar', 'Text'),
    open: bool(true),
    placement: selectType(['left', 'right'], 'left'),
  });

define('Tabs', 'navigation', 'div', '🗂️',
  { tabs: ['Overview', 'Settings'], active: 0 },
  {
    tabs: jsonProp([], 'Tabs (JSON)'),
    active: number(0, 'Active'),
  });

define('Breadcrumb', 'navigation', 'nav', '🥖',
  { items: ['Home', 'Docs', 'Studio'], separator: '/' },
  {
    items: jsonProp([], 'Items (JSON)'),
    separator: text('/', 'Separator'),
  });

define('Pagination', 'navigation', 'nav', '🔢',
  { page: 1, total: 5 },
  {
    page: number(1, 'Page'),
    total: number(1, 'Total'),
  });

define('Link', 'navigation', 'a', '🔗',
  { text: 'Link', href: '#', target: '_self' },
  {
    text: text('Link', 'Text'),
    href: text('#', 'Href'),
    target: selectType(['_self', '_blank'], '_self'),
  });

define('Menu', 'navigation', 'ul', '☰',
  { items: [{ label: 'Home', href: '#' }, { label: 'About', href: '#' }] },
  {
    items: jsonProp([], 'Items (JSON)'),
  });

// ── Feedback ────────────────────────────────────────────────────────

define('Alert', 'feedback', 'div', '⚠️',
  { variant: 'info', message: 'Alert message' },
  {
    variant: variant('info', ['info', 'success', 'warning', 'danger']),
    message: text('', 'Message'),
  });

define('Progress', 'feedback', 'div', '⏳',
  { value: 0, max: 100 },
  {
    value: number(0, 'Value'),
    max: number(100, 'Max'),
  });

define('Spinner', 'feedback', 'div', '⟳',
  { size: 'md' },
  {
    size: selectType(['sm', 'md', 'lg'], 'md'),
  });

define('GlassPanel', 'feedback', 'div', '🥛',
  {},
  {});

define('GradientBackground', 'feedback', 'div', '🌈',
  {},
  {});

define('BlurBackdrop', 'feedback', 'div', '🌫️',
  {},
  {});

define('Glow', 'feedback', 'div', '✨',
  { color: 'primary' },
  {
    color: selectType(['primary', 'secondary', 'success', 'warning', 'danger'], 'primary'),
  });

// ── Public API ──────────────────────────────────────────────────────

function registerComponent(meta) {
  if (!meta || !meta.name || !meta.category) {
    throw new Error('[xeon-studio] Component metadata must include name and category');
  }
  return define(
    meta.name,
    meta.category,
    meta.tag || 'div',
    meta.icon || '🧩',
    meta.defaultProps,
    meta.propSchema,
  );
}

function getComponent(name) {
  return registry.get(name) || null;
}

function getComponentsByCategory(category) {
  return (byCategory.get(category) || []).slice();
}

function getAllComponents() {
  return [...registry.values()];
}

function getCategories() {
  return CATEGORIES.slice();
}

export {
  registerComponent,
  getComponent,
  getComponentsByCategory,
  getAllComponents,
  getCategories,
  CATEGORIES,
  registry,
  byCategory,
};
export default {
  registerComponent,
  getComponent,
  getComponentsByCategory,
  getAllComponents,
  getCategories,
};
