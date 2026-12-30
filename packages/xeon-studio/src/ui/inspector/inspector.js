/**
 * @xeon/studio — Property Inspector panel
 *
 * Right-sidebar property sheet for Xeon Studio. Renders an editor for every
 * property of the currently selected component and writes changes back to the
 * store for live preview.
 *
 * The inspector is defensive: every store/registry method is optional, so it
 * can be dropped in before a full store implementation exists.
 *
 * Expected store interface (all optional):
 *   store.getSelected()        → { id, name, type, props } | null
 *   store.setProp(componentId, propName, value)
 *   store.duplicate(componentId) | store.delete(componentId)
 *   store.bringForward(componentId) | store.sendBackward(componentId)
 *   store.subscribe(listener)  → unsubscribe  (used to re-render on selection change)
 *
 * Expected registry interface:
 *   registry.get(componentType) → { label, groups: [{ name, props: [{ name, label, type, options?, ... }] }] }
 *   or registry[componentType]
 */

import { h, text } from '@xeon/runtime';
import {
    createTextEditor,
    createNumberEditor,
    createColorEditor,
    createBooleanEditor,
    createSelectEditor,
    createEditorForType,
} from './prop-editor.js';

// ── Styles ──────────────────────────────────────────────────────────────

const containerStyle = {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflowY: 'auto',
    backgroundColor: 'var(--xeon-color-surface, #ffffff)',
    borderLeft: '1px solid var(--xeon-color-border, #cbd5e1)',
    padding: '0.75rem 0.625rem',
    fontFamily: "var(--xeon-font-sans, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif)",
    fontSize: '0.85rem',
    color: 'var(--xeon-color-text-primary, #0f172a)',
    boxSizing: 'border-box',
};

const headerStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.875rem',
    paddingBottom: '0.5rem',
    borderBottom: '1px solid var(--xeon-color-border, #e2e8f0)',
};

const titleStyle = {
    margin: 0,
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--xeon-color-text-primary, #0f172a)',
};

const selectedStyle = {
    fontSize: '0.75rem',
    fontWeight: '500',
    color: 'var(--xeon-color-text-secondary, #475569)',
    background: 'var(--xeon-color-background, #f8fafc)',
    padding: '0.125rem 0.5rem',
    borderRadius: 'var(--xeon-radius-sm, 0.25rem)',
    border: '1px solid var(--xeon-color-border, #e2e8f0)',
};

const emptyStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem 0.5rem',
    color: 'var(--xeon-color-text-muted, #94a3b8)',
};

const emptyTitleStyle = {
    margin: '0 0 0.25rem 0',
    fontSize: '0.9rem',
    fontWeight: '600',
};

const emptyDescStyle = { margin: 0, fontSize: '0.8rem' };

const sectionTitleStyle = {
    margin: '0 0 0.5rem 0',
    fontSize: '0.7rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'var(--xeon-color-text-muted, #94a3b8)',
};

const propertiesStyle = { marginBottom: '1rem' };

const groupTitleStyle = {
    margin: '0.75rem 0 0.375rem 0',
    fontSize: '0.72rem',
    fontWeight: '600',
    color: 'var(--xeon-color-text-secondary, #475569)',
};

const rowStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.6rem',
};

const labelStyle = {
    minWidth: '88px',
    fontSize: '0.82rem',
    fontWeight: '500',
    color: 'var(--xeon-color-text-primary, #0f172a)',
    flexShrink: 0,
};

const editorWrapStyle = { flex: 1, minWidth: 0 };

const actionsStyle = {
    marginTop: '1rem',
    paddingTop: '0.625rem',
    borderTop: '1px solid var(--xeon-color-border, #e2e8f0)',
};

const actionGroupStyle = {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
};

const actionButtonStyle = {
    flex: 1,
    minWidth: 0,
    padding: '0.4rem 0.5rem',
    fontSize: '0.78rem',
    fontWeight: '500',
    fontFamily: 'inherit',
    backgroundColor: 'var(--xeon-color-background, #f8fafc)',
    border: '1px solid var(--xeon-color-border, #cbd5e1)',
    borderRadius: 'var(--xeon-radius-sm, 0.25rem)',
    color: 'var(--xeon-color-text-primary, #0f172a)',
    cursor: 'pointer',
    boxSizing: 'border-box',
};

// ── Helpers ─────────────────────────────────────────────────────────────

function resolveSelected(store) {
    if (!store) return null;
    if (typeof store.getSelected === 'function') return store.getSelected();
    if (store.selected) return store.selected;
    if (store.selection) return store.selection;
    return null;
}

function resolveMeta(registry, type) {
    if (!registry) return null;
    if (typeof registry.get === 'function') return registry.get(type);
    if (registry[type]) return registry[type];
    if (registry.components && registry.components[type]) return registry.components[type];
    return null;
}

function normalizeGroups(meta) {
    if (!meta) return [];
    if (Array.isArray(meta.groups)) return meta.groups;
    if (Array.isArray(meta.props)) return [{ name: 'Properties', props: meta.props }];
    if (meta.propSchema && typeof meta.propSchema === 'object') {
        const props = Object.entries(meta.propSchema).map(([name, schema]) => ({
            name,
            label: (schema && schema.label) || (name.charAt(0).toUpperCase() + name.slice(1)),
            type: (schema && schema.type) || 'text',
            options: schema && schema.options,
            default: schema && schema.default,
            description: schema && schema.description,
        }));
        return [{ name: 'Properties', props }];
    }
    return [];
}

function makeChangeHandler(store, componentId, propName) {
    return (next) => {
        if (!store) return;
        if (typeof store.setProp === 'function') {
            store.setProp(componentId, propName, next);
        } else if (typeof store.updateComponent === 'function') {
            store.updateComponent(componentId, { props: { [propName]: next } });
        }
    };
}

// ── Sub-views ───────────────────────────────────────────────────────────

function buildHeader(selected) {
    return h('div', { className: 'xeon-inspector-header', style: headerStyle }, [
        h('h2', { className: 'xeon-inspector-title', style: titleStyle }, 'Properties'),
        selected && h('span', { className: 'xeon-inspector-selected', style: selectedStyle },
            selected.name || selected.type || 'Component'),
    ]);
}

function buildEmptyState() {
    return h('div', { className: 'xeon-inspector-empty', style: emptyStyle }, [
        h('h3', { style: emptyTitleStyle }, 'No component selected'),
        h('p', { style: emptyDescStyle }, 'Select a component on the canvas to edit its properties.'),
    ]);
}

function buildPropRow(store, selected, prop) {
    const value = selected.props && selected.props[prop.name];
    const editor = createEditorForType(prop, value, makeChangeHandler(store, selected.id, prop.name));
    return h('div', { className: 'xeon-inspector-row', style: rowStyle }, [
        h('label', { className: 'xeon-inspector-label', style: labelStyle, title: prop.description || '' },
            text(prop.label || prop.name)),
        h('div', { className: 'xeon-inspector-editor-wrap', style: editorWrapStyle }, editor),
    ]);
}

function buildProperties(store, registry, selected) {
    const meta = resolveMeta(registry, selected.type);
    const groups = normalizeGroups(meta);
    const rows = [];
    const covered = new Set();

    for (const group of groups) {
        const groupProps = Array.isArray(group.props) ? group.props : [];
        if (groupProps.length === 0) continue;
        rows.push(h('h4', { className: 'xeon-inspector-group-title', style: groupTitleStyle },
            group.name || 'Properties'));
        for (const prop of groupProps) {
            covered.add(prop.name);
            rows.push(buildPropRow(store, selected, prop));
        }
    }

    // Any props present on the component but not declared in a group go under "Other".
    const extra = Object.keys(selected.props || {}).filter((name) => !covered.has(name));
    if (extra.length > 0) {
        rows.push(h('h4', { className: 'xeon-inspector-group-title', style: groupTitleStyle }, 'Other'));
        for (const name of extra) {
            rows.push(buildPropRow(store, selected, { name, label: name, type: 'text' }));
        }
    }

    return h('div', { className: 'xeon-inspector-properties', style: propertiesStyle }, [
        h('h3', { className: 'xeon-inspector-section-title', style: sectionTitleStyle }, 'Properties'),
        ...rows,
    ]);
}

function buildActions(store, selected) {
    const duplicateFn = store.duplicate
        ? () => store.duplicate(selected.id)
        : (store.duplicateComponent ? () => store.duplicateComponent(selected.id) : null);
    const deleteFn = store.delete
        ? () => store.delete(selected.id)
        : (store.removeComponent ? () => store.removeComponent(selected.id) : null);
    const bringForwardFn = store.bringForward
        ? () => store.bringForward(selected.id)
        : (store.updateComponent ? () => store.updateComponent(selected.id, { zIndex: (selected.zIndex || 0) + 1 }) : null);
    const sendBackwardFn = store.sendBackward
        ? () => store.sendBackward(selected.id)
        : (store.updateComponent ? () => store.updateComponent(selected.id, { zIndex: Math.max(0, (selected.zIndex || 0) - 1) }) : null);

    const actions = [
        { label: 'Duplicate', handler: duplicateFn },
        { label: 'Delete', handler: deleteFn },
        { label: 'Bring Forward', handler: bringForwardFn },
        { label: 'Send Backward', handler: sendBackwardFn },
    ];

    return h('div', { className: 'xeon-inspector-actions', style: actionsStyle }, [
        h('h3', { className: 'xeon-inspector-section-title', style: sectionTitleStyle }, 'Actions'),
        h('div', { className: 'xeon-inspector-action-group', style: actionGroupStyle },
            actions.map((action) => h('button', {
                className: 'xeon-inspector-button',
                disabled: !action.handler,
                onclick: action.handler ? (event) => { event.preventDefault(); action.handler(); } : undefined,
                style: actionButtonStyle,
            }, action.label)),
        ),
    ]);
}

// ── Public API ──────────────────────────────────────────────────────────

/**
 * createInspector(store, registry) → HTMLElement
 *
 * Mounts the Property Inspector panel. Re-renders when the selected component
 * changes (via store.subscribe). Inline editors keep focus while typing because
 * the panel only re-renders on selection change, not on every prop change.
 */
export function createInspector(store, registry) {
    const el = h('div', {
        className: 'xeon-inspector',
        style: containerStyle,
    });

    let lastSelectedKey = undefined;

    function render() {
        const selected = resolveSelected(store);
        const key = selected ? String(selected.id || selected.name || '') : null;

        // Skip re-render when the selection is unchanged so inline editors keep focus.
        if (key === lastSelectedKey && el.children.length > 0) {
            return;
        }
        lastSelectedKey = key;

        el.innerHTML = '';
        el.appendChild(buildHeader(selected));
        if (!selected) {
            el.appendChild(buildEmptyState());
        } else {
            el.appendChild(buildProperties(store, registry, selected));
            el.appendChild(buildActions(store, selected));
        }
    }

    if (store && typeof store.subscribe === 'function') {
        store.subscribe(render);
    }

    render();
    return el;
}
