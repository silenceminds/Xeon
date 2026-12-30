/**
 * @xeon/studio — Property editors
 *
 * Individual form controls for the Property Inspector. Each factory returns a
 * DOM element built with `h` from @xeon/runtime and reports changes through an
 * `onChange` callback. Editors are presentational: they render a value and emit
 * the next value; the inspector owns the store connection.
 *
 * Supported types: text, number, color, boolean, select / variant.
 */

import { h, text } from '@xeon/runtime';

// Shared input styling so every editor looks consistent in the property sheet.
const inputStyle = {
    width: '100%',
    padding: '0.375rem 0.5rem',
    fontSize: '0.82rem',
    fontFamily: 'inherit',
    backgroundColor: 'var(--xeon-color-surface, #ffffff)',
    border: '1px solid var(--xeon-color-border, #cbd5e1)',
    borderRadius: 'var(--xeon-radius-sm, 0.25rem)',
    color: 'var(--xeon-color-text-primary, #0f172a)',
    boxSizing: 'border-box',
};

/**
 * createTextEditor(prop, value, onChange) → <input type="text">
 */
export function createTextEditor(prop, value, onChange) {
    return h('input', {
        type: 'text',
        className: 'xeon-inspector-input xeon-inspector-text',
        style: inputStyle,
        value: value == null ? '' : String(value),
        placeholder: prop.placeholder || '',
        oninput: (event) => onChange(event.target.value),
        title: prop.description || '',
    });
}

/**
 * createNumberEditor(prop, value, onChange) → <input type="number">
 */
export function createNumberEditor(prop, value, onChange) {
    const numericValue =
        value == null || value === '' ? '' : String(value);
    return h('input', {
        type: 'number',
        className: 'xeon-inspector-input xeon-inspector-number',
        style: inputStyle,
        value: numericValue,
        min: prop.min != null ? String(prop.min) : undefined,
        max: prop.max != null ? String(prop.max) : undefined,
        step: prop.step != null ? String(prop.step) : undefined,
        placeholder: prop.placeholder || '',
        oninput: (event) => {
            const raw = event.target.value;
            if (raw === '') {
                onChange('');
                return;
            }
            const parsed = Number(raw);
            onChange(Number.isNaN(parsed) ? raw : parsed);
        },
        title: prop.description || '',
    });
}

/**
 * createColorEditor(prop, value, onChange) → <input type="color">
 */
export function createColorEditor(prop, value, onChange) {
    return h('input', {
        type: 'color',
        className: 'xeon-inspector-input xeon-inspector-color',
        style: { ...inputStyle, padding: '0.3rem', height: '2rem', cursor: 'pointer' },
        value: value || '#000000',
        oninput: (event) => onChange(event.target.value),
        onchange: (event) => onChange(event.target.value),
        title: prop.description || '',
    });
}

/**
 * createBooleanEditor(prop, value, onChange) → <label><input type="checkbox"> label</label>
 */
export function createBooleanEditor(prop, value, onChange) {
    return h(
        'label',
        {
            className: 'xeon-inspector-boolean',
            style: {
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                cursor: 'pointer',
                fontSize: '0.82rem',
                fontWeight: '500',
                margin: 0,
            },
        },
        [
            h('input', {
                type: 'checkbox',
                className: 'xeon-inspector-checkbox',
                style: { width: '1rem', height: '1rem', flexShrink: 0 },
                checked: !!value,
                onchange: (event) => onChange(event.target.checked),
            }),
            text(prop.label || prop.name),
        ]
    );
}

/**
 * createSelectEditor(prop, value, onChange, options) → <select><option>...</option></select>
 *
 * `options` may be an array of strings or { value, label } objects.
 */
export function createSelectEditor(prop, value, onChange, options) {
    const opts = Array.isArray(options)
        ? options
        : Array.isArray(prop.options)
            ? prop.options
            : [];
    return h(
        'select',
        {
            className: 'xeon-inspector-input xeon-inspector-select',
            style: inputStyle,
            value: value == null ? '' : String(value),
            onchange: (event) => onChange(event.target.value),
            title: prop.description || '',
        },
        opts.map((option) => {
            const optValue = option && option.value !== undefined ? option.value : option;
            const optLabel = option && option.label !== undefined ? option.label : String(option);
            return h('option', {
                value: String(optValue),
                selected: String(optValue) === String(value),
            }, optLabel);
        })
    );
}

/**
 * createJsonEditor(prop, value, onChange) → <textarea> for array/object props
 *
 * Safely parses JSON before calling onChange so array-consuming @xeon/ui
 * components never receive raw strings and crash calling .map().
 */
export function createJsonEditor(prop, value, onChange) {
    const formatted = value == null
        ? '[]'
        : (typeof value === 'string' ? value : JSON.stringify(value, null, 2));
    const el = h('textarea', {
        rows: 3,
        className: 'xeon-inspector-input xeon-inspector-json',
        style: { ...inputStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.75rem', resize: 'vertical' },
        value: formatted,
        placeholder: prop.placeholder || '[]',
        oninput: (event) => {
            try {
                const parsed = JSON.parse(event.target.value);
                el.style.borderColor = '';
                onChange(parsed);
            } catch {
                el.style.borderColor = '#ef4444';
            }
        },
        title: prop.description || 'Valid JSON array or object',
    });
    return el;
}

/**
 * Resolve the editor factory for a property type.
 * Falls back to a text input for unknown types.
 */
export function createEditorForType(prop, value, onChange) {
    const type = String(prop.type || 'text').toLowerCase();
    switch (type) {
        case 'text': return createTextEditor(prop, value, onChange);
        case 'number': return createNumberEditor(prop, value, onChange);
        case 'color': return createColorEditor(prop, value, onChange);
        case 'boolean': return createBooleanEditor(prop, value, onChange);
        case 'json': return createJsonEditor(prop, value, onChange);
        case 'select':
        case 'variant': return createSelectEditor(prop, value, onChange, prop.options);
        default: return createTextEditor(prop, value, onChange);
    }
}
