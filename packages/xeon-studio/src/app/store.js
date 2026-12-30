/**
 * @xeon/studio — Store & component registry
 *
 * Reactive, undo/redo-capable state for the designer.
 * Holds the component tree, selection, history, and the @xeon/ui component registry.
 * Plain vanilla JavaScript — no framework.
 *
 * Node shape:
 *   {
 *     id: string,          // unique id
 *     type: string,        // @xeon/ui component name (e.g. 'Container', 'Button')
 *     props: object,       // component props
 *     children: string[],  // child node ids (ordered)
 *     x: number, y: number,          // position relative to parent (or canvas for roots)
 *     width: number, height: number, // bounds
 *   }
 */

// ── Unique id ─────────────────────────────────────────────────────────────

function uid(prefix = 'c') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 10)}`;
}

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

// ── Component registry (palette metadata + default props/size) ────────────

// One entry per @xeon/ui component. Used by the palette and by new-node defaults.
const REGISTRY = [
    // ── Layout ──
    { type: 'Container',   category: 'Layout',   label: 'Container',   defaultProps: { layout: 'flex', gap: '1rem', padding: '1rem' },                   defaultSize: { width: 340, height: 220 } },
    { type: 'Stack',       category: 'Layout',   label: 'Stack',       defaultProps: { gap: '1rem', padding: '1rem' },                                   defaultSize: { width: 300, height: 200 } },
    { type: 'Grid',        category: 'Layout',   label: 'Grid',        defaultProps: { columns: 'repeat(3, 1fr)', gap: '1rem', padding: '1rem' },          defaultSize: { width: 340, height: 240 } },
    { type: 'Flex',        category: 'Layout',   label: 'Flex',        defaultProps: { gap: '1rem', padding: '1rem' },                                   defaultSize: { width: 320, height: 200 } },
    { type: 'Section',     category: 'Layout',   label: 'Section',     defaultProps: { padding: '1rem' },                                                defaultSize: { width: 400, height: 200 } },
    { type: 'Box',         category: 'Layout',   label: 'Box',         defaultProps: { padding: 'md' },                                                  defaultSize: { width: 200, height: 150 } },
    { type: 'Spacer',      category: 'Layout',   label: 'Spacer',      defaultProps: { height: '2rem' },                                                 defaultSize: { width: 100, height: 40 } },
    { type: 'Divider',     category: 'Layout',   label: 'Divider',     defaultProps: { variant: 'secondary' },                                           defaultSize: { width: 200, height: 20 } },

    // ── Typography ──
    { type: 'Text',        category: 'Typography', label: 'Text',        defaultProps: { size: 'base', children: 'Text' },                                defaultSize: { width: 220, height: 40 } },
    { type: 'Heading',     category: 'Typography', label: 'Heading',     defaultProps: { level: 'h1', size: '3xl', weight: 'bold', children: 'Heading' },    defaultSize: { width: 300, height: 60 } },
    { type: 'Paragraph',   category: 'Typography', label: 'Paragraph',   defaultProps: { size: 'base', children: 'Paragraph' },                            defaultSize: { width: 300, height: 80 } },
    { type: 'Label',       category: 'Typography', label: 'Label',       defaultProps: { size: 'sm', children: 'Label' },                                  defaultSize: { width: 120, height: 24 } },
    { type: 'Caption',     category: 'Typography', label: 'Caption',     defaultProps: { size: 'xs', color: 'muted', children: 'Caption' },                defaultSize: { width: 200, height: 20 } },

    // ── Forms ──
    { type: 'Button',      category: 'Forms',     label: 'Button',      defaultProps: { variant: 'primary', size: 'md', children: 'Button' },             defaultSize: { width: 140, height: 44 } },
    { type: 'Input',       category: 'Forms',     label: 'Input',       defaultProps: { placeholder: 'Enter text…' },                                     defaultSize: { width: 220, height: 44 } },
    { type: 'Checkbox',    category: 'Forms',     label: 'Checkbox',    defaultProps: { label: 'Checkbox' },                                              defaultSize: { width: 160, height: 32 } },
    { type: 'Switch',      category: 'Forms',     label: 'Switch',      defaultProps: { label: 'Switch' },                                                defaultSize: { width: 140, height: 32 } },
    { type: 'Select',      category: 'Forms',     label: 'Select',      defaultProps: { placeholder: 'Select…', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] }, defaultSize: { width: 200, height: 44 } },
    { type: 'Textarea',    category: 'Forms',     label: 'Textarea',    defaultProps: { placeholder: 'Type here…', rows: 4 },                             defaultSize: { width: 300, height: 120 } },
    { type: 'Radio',       category: 'Forms',     label: 'Radio',       defaultProps: { name: 'group1', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] }, defaultSize: { width: 200, height: 80 } },
    { type: 'Form',        category: 'Forms',     label: 'Form',        defaultProps: {},                                                                 defaultSize: { width: 300, height: 200 } },

    // ── Display ──
    { type: 'Card',        category: 'Display',   label: 'Card',        defaultProps: { variant: 'filled', padding: 'md', children: 'Card' },             defaultSize: { width: 260, height: 180 } },
    { type: 'Badge',       category: 'Display',   label: 'Badge',       defaultProps: { variant: 'secondary', size: 'sm', children: 'Badge' },            defaultSize: { width: 80, height: 28 } },
    { type: 'Avatar',      category: 'Display',   label: 'Avatar',      defaultProps: { size: 'md', alt: 'User' },                                        defaultSize: { width: 56, height: 56 } },
    { type: 'Image',       category: 'Display',   label: 'Image',       defaultProps: { src: '', alt: 'Image', width: 200, height: 120 },                  defaultSize: { width: 200, height: 120 } },
    { type: 'List',        category: 'Display',   label: 'List',        defaultProps: { items: ['Item 1', 'Item 2', 'Item 3'] },                            defaultSize: { width: 220, height: 120 } },
    { type: 'Table',       category: 'Display',   label: 'Table',       defaultProps: { columns: ['Col 1', 'Col 2'], rows: [['a', 'b'], ['c', 'd']] },       defaultSize: { width: 320, height: 160 } },
    { type: 'Skeleton',    category: 'Display',   label: 'Skeleton',    defaultProps: { width: '100%', height: '1rem' },                                  defaultSize: { width: 200, height: 40 } },

    // ── Overlays ──
    { type: 'Modal',       category: 'Overlays',  label: 'Modal',       defaultProps: { open: true, title: 'Modal', children: 'Modal content' },           defaultSize: { width: 400, height: 300 } },
    { type: 'Dialog',      category: 'Overlays',  label: 'Dialog',      defaultProps: { open: true, title: 'Dialog', children: 'Dialog body' },           defaultSize: { width: 360, height: 240 } },
    { type: 'Tooltip',     category: 'Overlays',  label: 'Tooltip',     defaultProps: { content: 'Tooltip' },                                             defaultSize: { width: 120, height: 28 } },
    { type: 'Toast',       category: 'Overlays',  label: 'Toast',       defaultProps: { message: 'Toast notification', variant: 'info' },                 defaultSize: { width: 260, height: 56 } },
    { type: 'Popover',     category: 'Overlays',  label: 'Popover',     defaultProps: { open: true, content: 'Popover content' },                         defaultSize: { width: 200, height: 120 } },
    { type: 'Drawer',      category: 'Overlays',  label: 'Drawer',      defaultProps: { open: true, placement: 'right', children: 'Drawer' },             defaultSize: { width: 300, height: 400 } },

    // ── Navigation ──
    { type: 'Navbar',      category: 'Navigation', label: 'Navbar',      defaultProps: { children: 'Navbar' },                                          defaultSize: { width: 800, height: 60 } },
    { type: 'Sidebar',     category: 'Navigation', label: 'Sidebar',     defaultProps: { open: true, placement: 'left', children: 'Sidebar' },           defaultSize: { width: 240, height: 400 } },
    { type: 'Tabs',        category: 'Navigation', label: 'Tabs',        defaultProps: { active: 0, tabs: [{ label: 'Tab 1' }, { label: 'Tab 2' }] },       defaultSize: { width: 300, height: 200 } },
    { type: 'Breadcrumb',  category: 'Navigation', label: 'Breadcrumb',  defaultProps: { items: ['Home', 'Docs', 'Studio'], separator: '/' },             defaultSize: { width: 300, height: 40 } },
    { type: 'Pagination',  category: 'Navigation', label: 'Pagination',  defaultProps: { page: 1, total: 5 },                                            defaultSize: { width: 220, height: 40 } },
    { type: 'Link',        category: 'Navigation', label: 'Link',        defaultProps: { href: '#', children: 'Link' },                                  defaultSize: { width: 100, height: 24 } },
    { type: 'Menu',        category: 'Navigation', label: 'Menu',        defaultProps: { items: [{ label: 'Item 1', href: '#' }, { label: 'Item 2', href: '#' }] }, defaultSize: { width: 180, height: 100 } },

    // ── Feedback ──
    { type: 'Alert',         category: 'Feedback', label: 'Alert',         defaultProps: { variant: 'info', message: 'Alert message' },                  defaultSize: { width: 300, height: 60 } },
    { type: 'Progress',      category: 'Feedback', label: 'Progress',      defaultProps: { value: 60, max: 100 },                                        defaultSize: { width: 300, height: 24 } },
    { type: 'Spinner',       category: 'Feedback', label: 'Spinner',       defaultProps: { size: 'md' },                                               defaultSize: { width: 40, height: 40 } },
    { type: 'GlassPanel',    category: 'Feedback', label: 'GlassPanel',    defaultProps: { children: 'Glass panel' },                                  defaultSize: { width: 260, height: 160 } },
    { type: 'GradientBackground', category: 'Feedback', label: 'GradientBackground', defaultProps: { children: 'Gradient' },                           defaultSize: { width: 300, height: 200 } },
    { type: 'BlurBackdrop',  category: 'Feedback', label: 'BlurBackdrop',  defaultProps: {},                                                          defaultSize: { width: 200, height: 150 } },
    { type: 'Glow',          category: 'Feedback', label: 'Glow',          defaultProps: { color: 'primary', children: 'Glow' },                       defaultSize: { width: 160, height: 80 } },
];

function findRegistry(type) {
    return REGISTRY.find((r) => r.type === type);
}

// ── Store ─────────────────────────────────────────────────────────────────

export function createStore({ h, render, component, ui } = {}) {
    let components = [];
    let selectedId = null;
    let history = [];
    let historyIndex = -1;
    const MAX_HISTORY = 50;
    const listeners = new Set();
    let batching = 0;

    // Drop handler: (type, x, y) -> void. Set by the studio when wiring DND.
    let onDrop = null;

    function snapshot() {
        return { components: clone(components), selectedId };
    }

    function restore(snap) {
        components = snap.components;
        selectedId = snap.selectedId;
    }

    function pushHistory() {
        if (batching) return;
        history = history.slice(0, historyIndex + 1);
        history.push(snapshot());
        if (history.length > MAX_HISTORY) history.shift();
        historyIndex = history.length - 1;
    }

    function canUndo() {
        return historyIndex > 0;
    }

    function canRedo() {
        return historyIndex < history.length - 1;
    }

    function undo() {
        if (!canUndo()) return;
        historyIndex -= 1;
        restore(history[historyIndex]);
        emit();
    }

    function redo() {
        if (!canRedo()) return;
        historyIndex += 1;
        restore(history[historyIndex]);
        emit();
    }

    function emit() {
        if (batching) return;
        for (const fn of listeners) fn();
    }

    function apply(fn, shouldPush = true) {
        fn();
        if (shouldPush && !batching) pushHistory();
        emit();
    }

    // ── Graph helpers ───────────────────────────────────────────────────

    function getNode(id) {
        return components.find((n) => n.id === id);
    }

    function getParent(node) {
        for (const p of components) {
            if (p.children.includes(node.id)) return p;
        }
        return null;
    }

    function getChildren(node) {
        return node.children.map((id) => getNode(id)).filter(Boolean);
    }

    function getRootNodes() {
        return components.filter((n) => !getParent(n));
    }

    // Absolute canvas position of a node (x,y are relative to parent).
    function absolutePosition(node) {
        let x = node.x;
        let y = node.y;
        let cur = node;
        let guard = 0;
        while ((cur = getParent(cur)) && guard++ < 100) {
            x += cur.x;
            y += cur.y;
        }
        return { x, y };
    }

    function nodeBounds(node) {
        const { x, y } = absolutePosition(node);
        return { id: node.id, type: node.type, x, y, width: node.width, height: node.height };
    }

    // Deepest node whose bounds contain (px, py). Used for drop nesting.
    function hitTest(px, py) {
        let best = null;
        function walk(node) {
            const b = nodeBounds(node);
            if (px >= b.x && px <= b.x + b.width && py >= b.y && py <= b.y + b.height) {
                best = node;
                getChildren(node).forEach(walk);
            }
        }
        getRootNodes().forEach(walk);
        return best;
    }

    // ── Mutations ───────────────────────────────────────────────────────

    function addNode(node, parentId = null, index = null) {
        const parent = parentId ? getNode(parentId) : null;
        apply(() => {
            if (parent) {
                const at = index == null ? parent.children.length : index;
                parent.children.splice(at, 0, node.id);
            } else {
                components.push(node);
            }
            // Roots are absolute on canvas; children are relative to parent.
            if (!parent) {
                node.x = node.x == null ? 20 : node.x;
                node.y = node.y == null ? 20 : node.y;
            }
            selectedId = node.id; // auto-select the newly added node
        }, true);
    }

    function updateNode(id, patches) {
        apply(() => {
            const node = getNode(id);
            if (!node) return;
            if (patches.props) {
                node.props = { ...node.props, ...patches.props };
                delete patches.props;
            }
            Object.assign(node, patches);
        }, true);
    }

    function setNodePosition(id, x, y) {
        // Live move (drag). Emits for visual feedback but does NOT push history;
        // history is committed once at the end of the drag via commitBatch().
        const node = getNode(id);
        if (!node) return;
        node.x = x;
        node.y = y;
        emit();
    }

    function startBatch() {
        batching += 1;
    }

    function commitBatch() {
        if (batching > 0) batching -= 1;
        if (batching === 0) {
            pushHistory();
            emit();
        }
    }

    function removeNode(id) {
        apply(() => {
            const node = getNode(id);
            if (!node) return;
            // Remove descendants too.
            const toRemove = [];
            function collect(n) {
                toRemove.push(n.id);
                getChildren(n).forEach(collect);
            }
            collect(node);
            components = components.filter((n) => !toRemove.includes(n.id));
            // Remove from parent's children list.
            const parent = getParent(node);
            if (parent) {
                parent.children = parent.children.filter((cid) => !toRemove.includes(cid));
            }
            if (selectedId && toRemove.includes(selectedId)) {
                selectedId = parent ? parent.id : null;
            }
        }, true);
    }

    function selectNode(id) {
        apply(() => {
            selectedId = id;
        }, false);
    }

    function clear() {
        apply(() => {
            components = [];
            selectedId = null;
        }, true);
    }

    // ── Public API ──────────────────────────────────────────────────────

    const store = {
        h,
        render,
        component,
        ui,
        get state() {
            return { components, selectedId };
        },
        get registry() {
            return REGISTRY;
        },
        getComponent(type) {
            return findRegistry(type);
        },
        getNode,
        getRootNodes,
        getChildren,
        getParent,
        absolutePosition,
        nodeBounds,
        hitTest,
        onDrop,
        set onDrop(fn) {
            onDrop = fn;
        },
        subscribe(fn) {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        emit,
        apply,
        startBatch,
        commitBatch,
        addNode,
        updateNode,
        setNodePosition,
        removeNode,
        selectNode,
        clear,
        canUndo,
        canRedo,
        undo,
        redo,
    };

    // Seed with an empty state + initial history entry.
    pushHistory();

    return store;
}
