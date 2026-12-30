/**
 * @xeon/ui — Form components
 *
 * Vanilla JavaScript form components for the Xeon frontend.
 */

import { h } from '@xeon/runtime';
import { normalizeChildren, classes, variantClass, mergeStyle } from './_utils.js';

/**
 * Input — text input field
 * Props: id, name, type, placeholder, value, disabled, required, readonly, ariaLabel, onChange, onchange, oninput, class, className, style
 */
function Input(props) {
  const p = props || {};
  const {
    id, name, type = 'text', placeholder, value, disabled, required, readonly,
    ariaLabel, 'aria-label': ariaLabelAttr,
    onChange, onchange, oninput, style,
  } = p;
  const handler = oninput || onChange || onchange;
  return h('input', {
    id: id || undefined,
    name: name || undefined,
    type,
    placeholder,
    value,
    disabled: disabled || undefined,
    required: required || undefined,
    readonly: readonly || undefined,
    'aria-label': ariaLabel || ariaLabelAttr || undefined,
    className: classes('input', p),
    style: mergeStyle(null, style),
    oninput: handler || undefined,
  });
}

/**
 * Button — interactive button
 * Props: type, variant, size, disabled, ariaLabel, action, onClick, onclick, class, className, style, children
 */
function Button(props) {
  const p = props || {};
  const {
    type = 'button', variant = 'primary', size = 'md', disabled,
    ariaLabel, 'aria-label': ariaLabelAttr,
    action, onClick, onclick, style, children,
  } = p;
  const clickHandler = onClick || onclick || action;
  return h('button', {
    type,
    disabled: disabled || undefined,
    'aria-label': ariaLabel || ariaLabelAttr || undefined,
    className: classes(`button ${variantClass(variant, 'button')} button--${size}`, p),
    style: mergeStyle(null, style),
    onclick: clickHandler || undefined,
  }, ...normalizeChildren(children));
}

/**
 * Checkbox — checkbox with optional label wrapper
 * Props: id, name, checked, onChange, onchange, label, disabled, required, class, className, style
 */
function Checkbox(props) {
  const p = props || {};
  const { id, name, checked, onChange, onchange, label, disabled, required, style } = p;
  const handler = onChange || onchange;
  const input = h('input', {
    id: id || undefined,
    name: name || undefined,
    type: 'checkbox',
    checked: checked || undefined,
    disabled: disabled || undefined,
    required: required || undefined,
    onchange: handler || undefined,
  });
  return h('label', {
    className: classes('checkbox', p),
    style: mergeStyle(null, style),
  }, input, label ? h('span', { className: 'checkbox-label' }, label) : null);
}

/**
 * Switch — accessible toggle switch styled as a slider
 * Props: id, name, checked, onChange, onchange, label, disabled, ariaLabel, class, className, style
 */
function Switch(props) {
  const p = props || {};
  const {
    id, name, checked = false, onChange, onchange, label, disabled,
    ariaLabel, 'aria-label': ariaLabelAttr, style,
  } = p;
  const handler = onChange || onchange;
  const input = h('input', {
    id: id || undefined,
    name: name || undefined,
    type: 'checkbox',
    role: 'switch',
    'aria-checked': String(Boolean(checked)),
    'aria-label': ariaLabel || ariaLabelAttr || (typeof label === 'string' ? label : undefined),
    checked: checked || undefined,
    disabled: disabled || undefined,
    onchange: handler || undefined,
  });
  return h('label', {
    className: classes('switch', p),
    style: mergeStyle(null, style),
  }, input, h('span', { className: 'switch-slider', 'aria-hidden': 'true' }), label ? h('span', { className: 'switch-label' }, label) : null);
}

/**
 * Select — dropdown select
 * Props: id, name, options, value, onChange, onchange, disabled, placeholder, required, ariaLabel, class, className, style
 */
function Select(props) {
  const p = props || {};
  const {
    id, name, options = [], value, onChange, onchange, disabled,
    placeholder, required, ariaLabel, 'aria-label': ariaLabelAttr, style,
  } = p;
  const handler = onChange || onchange;
  const optionNodes = [];
  if (placeholder) {
    optionNodes.push(
      h('option', {
        value: '',
        disabled: true,
        selected: value == null || value === '',
        hidden: true,
      }, placeholder)
    );
  }
  for (const opt of options) {
    optionNodes.push(
      h('option', {
        value: opt.value,
        disabled: opt.disabled || undefined,
        selected: value != null && opt.value == value,
      }, opt.label)
    );
  }
  return h('select', {
    id: id || undefined,
    name: name || undefined,
    value,
    disabled: disabled || undefined,
    required: required || undefined,
    'aria-label': ariaLabel || ariaLabelAttr || undefined,
    className: classes('select', p),
    style: mergeStyle(null, style),
    onchange: handler || undefined,
  }, ...optionNodes);
}

/**
 * Textarea — multi-line text input
 * Props: id, name, value, placeholder, disabled, rows, required, ariaLabel, onChange, onchange, oninput, class, className, style
 */
function Textarea(props) {
  const p = props || {};
  const {
    id, name, value, placeholder, disabled, rows, required,
    ariaLabel, 'aria-label': ariaLabelAttr,
    onChange, onchange, oninput, style,
  } = p;
  const handler = oninput || onChange || onchange;
  return h('textarea', {
    id: id || undefined,
    name: name || undefined,
    placeholder,
    value,
    disabled: disabled || undefined,
    rows: rows || undefined,
    required: required || undefined,
    'aria-label': ariaLabel || ariaLabelAttr || undefined,
    className: classes('textarea', p),
    style: mergeStyle(null, style),
    oninput: handler || undefined,
  });
}

/**
 * Radio — accessible group of radio buttons
 * Props: options, value, onChange, onchange, name, legend, ariaLabel, class, className, style
 */
function Radio(props) {
  const p = props || {};
  const {
    options = [], value, onChange, onchange, name, legend,
    ariaLabel, 'aria-label': ariaLabelAttr, style,
  } = p;
  const handler = onChange || onchange;
  const items = options.map((opt) =>
    h('label', { className: 'radio-item' },
      h('input', {
        type: 'radio',
        name,
        value: opt.value,
        checked: value != null && opt.value == value,
        disabled: opt.disabled || undefined,
        onchange: handler || undefined,
      }),
      h('span', null, opt.label)
    )
  );
  return h('div', {
    role: 'radiogroup',
    'aria-label': ariaLabel || ariaLabelAttr || legend || name || undefined,
    className: classes('radio', p),
    style: mergeStyle(null, style),
  }, ...items);
}

/**
 * Form — form element with submit handler
 * Props: onSubmit, onsubmit, action, class, className, style, children
 */
function Form(props) {
  const p = props || {};
  const { onSubmit, onsubmit, action, style, children } = p;
  const handler = onSubmit || onsubmit || (typeof action === 'function' ? action : undefined);
  return h('form', {
    action: typeof action === 'string' ? action : undefined,
    className: classes('form', p),
    style: mergeStyle(null, style),
    onsubmit: handler || undefined,
  }, ...normalizeChildren(children));
}

export { Input, Button, Checkbox, Switch, Select, Textarea, Radio, Form };
export default { Input, Button, Checkbox, Switch, Select, Textarea, Radio, Form };
