/**
 * @xeon/runtime — Vanilla JavaScript runtime for Xeon frontend UI
 *
 * Provides:
 *   h(tag, props, ...children)      — create DOM elements (hyperscript-style)
 *   useState(initialValue)          — reactive state hook returning [value, setValue]
 *   useEffect(fn, deps)             — side-effect hook with optional cleanup
 *   render(vdom, container)         — mount a component tree to a DOM node
 *   text(value)                     — create a text node
 *   component(renderFn)             — wrap a render function as a stateful component
 *   Signal                          — reactive value container
 *
 * No React. No TypeScript. No build step. Just plain JavaScript and the DOM.
 */

// ── Signal (reactive primitive) ──────────────────────────────────────────

class Signal {
    constructor(value) {
        this._value = value;
        this._subscribers = new Set();
    }

    get() {
        return this._value;
    }

    set(value) {
        if (Object.is(value, this._value)) return;
        this._value = value;
        for (const fn of this._subscribers) {
            fn();
        }
    }

    subscribe(fn) {
        this._subscribers.add(fn);
        return () => this._subscribers.delete(fn);
    }
}

// Active component stack for safe nested rendering
let _currentComponent = null;

// ── Focus / selection preservation ───────────────────────────────────────

function captureFocus(container) {
    if (typeof document === 'undefined' || !container) return null;
    const active = document.activeElement;
    if (!active || !container.contains(active)) return null;

    const tag = active.tagName;
    const id = active.id || null;
    const name = active.getAttribute ? active.getAttribute('name') : null;
    const type = active.type || null;

    let index = -1;
    if (container.querySelectorAll) {
        const candidates = container.querySelectorAll(tag.toLowerCase());
        for (let i = 0; i < candidates.length; i++) {
            if (candidates[i] === active) {
                index = i;
                break;
            }
        }
    }

    let selectionStart = null;
    let selectionEnd = null;
    try {
        if (typeof active.selectionStart === 'number') {
            selectionStart = active.selectionStart;
            selectionEnd = active.selectionEnd;
        }
    } catch (_) {
        // Some input types (e.g. number, checkbox) do not support selectionStart
    }

    return { tag, id, name, type, index, selectionStart, selectionEnd };
}

function restoreFocus(container, snapshot) {
    if (!snapshot || !container || !container.querySelectorAll) return;

    let target = null;
    if (snapshot.id && container.querySelector) {
        try {
            target = container.querySelector('#' + snapshot.id);
        } catch (_) {
            target = null;
        }
    }
    if (!target && snapshot.name) {
        const selector = snapshot.tag.toLowerCase() + '[name="' + snapshot.name.replace(/"/g, '\\"') + '"]';
        if (container.querySelector) {
            target = container.querySelector(selector);
        }
    }
    if (!target && snapshot.index >= 0) {
        const candidates = container.querySelectorAll(snapshot.tag.toLowerCase());
        if (candidates[snapshot.index]) {
            target = candidates[snapshot.index];
        }
    }

    if (target && typeof target.focus === 'function') {
        try {
            target.focus();
            if (snapshot.selectionStart !== null && typeof target.setSelectionRange === 'function') {
                target.setSelectionRange(snapshot.selectionStart, snapshot.selectionEnd);
            }
        } catch (_) {
            // Ignore focus/selection restoration errors on non-text controls
        }
    }
}

// ── Effects ──────────────────────────────────────────────────────────────

function depsChanged(prevDeps, nextDeps) {
    if (nextDeps === undefined || prevDeps === undefined) return true;
    if (prevDeps.length !== nextDeps.length) return true;
    for (let i = 0; i < nextDeps.length; i++) {
        if (!Object.is(prevDeps[i], nextDeps[i])) return true;
    }
    return false;
}

function flushEffects(comp) {
    const pending = comp._pendingEffects;
    comp._pendingEffects = [];
    for (let i = 0; i < pending.length; i++) {
        const { idx, fn, deps } = pending[i];
        const prev = comp._effects[idx];
        if (!prev || depsChanged(prev.deps, deps)) {
            if (prev && typeof prev.cleanup === 'function') {
                try {
                    prev.cleanup();
                } catch (_) {
                    // Do not break remaining effects on cleanup error
                }
            }
            const cleanup = fn();
            comp._effects[idx] = {
                deps,
                cleanup: typeof cleanup === 'function' ? cleanup : null,
            };
        }
    }
}

// ── Fragment anchor helpers ──────────────────────────────────────────────

function isFragmentNode(node) {
    return node && node.nodeType === 11;
}

function wrapFragmentWithAnchors(frag, startMarker, endMarker) {
    const wrapper = document.createDocumentFragment();
    wrapper.appendChild(startMarker);
    wrapper.appendChild(frag);
    wrapper.appendChild(endMarker);
    return wrapper;
}

function replaceRange(parent, startMarker, endMarker, newNode) {
    let cur = startMarker.nextSibling;
    while (cur && cur !== endMarker) {
        const next = cur.nextSibling;
        parent.removeChild(cur);
        cur = next;
    }
    parent.insertBefore(newNode, endMarker);
}

// ── Component registration ───────────────────────────────────────────────

class Component {
    constructor(renderFn, props) {
        this._renderFn = renderFn;
        this._props = props;
        this._states = [];
        this._stateIndex = 0;
        this._effects = [];
        this._pendingEffects = [];
        this._effectIndex = 0;
        this._dom = null;
        this._container = null;
        this._startMarker = null;
        this._endMarker = null;
        this._mounted = false;
    }

    _executeRender() {
        const prevComponent = _currentComponent;
        _currentComponent = this;
        this._stateIndex = 0;
        this._effectIndex = 0;
        this._pendingEffects = [];
        try {
            const out = this._renderFn(this._props);
            if (out instanceof Node) return out;
            if (out === null || out === undefined || out === false || out === true) {
                return document.createTextNode('');
            }
            return document.createTextNode(String(out));
        } finally {
            _currentComponent = prevComponent;
        }
    }

    _attachToNode(node) {
        if (node && typeof node === 'object') {
            node.__xeonComponent = this;
        }
    }

    _prepareMountNode(node) {
        if (isFragmentNode(node)) {
            this._startMarker = document.createComment('xeon-start');
            this._endMarker = document.createComment('xeon-end');
            const wrapped = wrapFragmentWithAnchors(node, this._startMarker, this._endMarker);
            this._dom = this._startMarker;
            this._attachToNode(this._startMarker);
            return wrapped;
        }
        this._startMarker = null;
        this._endMarker = null;
        this._dom = node;
        this._attachToNode(node);
        return node;
    }

    _rerender() {
        const container = this._container || (this._dom && this._dom.parentNode) || null;
        if (!container) return;
        this._container = container;

        const focusSnap = captureFocus(container);
        const newDom = this._executeRender();

        if (this._startMarker && this._endMarker && this._endMarker.parentNode === container) {
            if (isFragmentNode(newDom)) {
                replaceRange(container, this._startMarker, this._endMarker, newDom);
            } else {
                replaceRange(container, this._startMarker, this._endMarker, newDom);
            }
        } else if (this._dom && this._dom.parentNode === container) {
            if (isFragmentNode(newDom)) {
                const startMarker = document.createComment('xeon-start');
                const endMarker = document.createComment('xeon-end');
                const wrapped = wrapFragmentWithAnchors(newDom, startMarker, endMarker);
                container.replaceChild(wrapped, this._dom);
                this._startMarker = startMarker;
                this._endMarker = endMarker;
                this._dom = startMarker;
                this._attachToNode(startMarker);
            } else {
                container.replaceChild(newDom, this._dom);
                this._dom = newDom;
                this._attachToNode(newDom);
            }
        } else {
            return;
        }

        restoreFocus(container, focusSnap);
        flushEffects(this);
    }

    _mountInto(container) {
        this._container = container;
        const rendered = this._executeRender();
        const mountNode = this._prepareMountNode(rendered);
        container.appendChild(mountNode);
        this._mounted = true;
        flushEffects(this);
        return mountNode;
    }

    _unmount() {
        for (let i = 0; i < this._effects.length; i++) {
            const eff = this._effects[i];
            if (eff && typeof eff.cleanup === 'function') {
                try {
                    eff.cleanup();
                } catch (_) {
                    // Ignore cleanup errors on unmount
                }
            }
        }
        this._effects = [];
        this._mounted = false;
    }
}

function component(renderFn) {
    function XeonComponent(props) {
        const comp = new Component(renderFn, props);
        const rendered = comp._executeRender();
        const mountNode = comp._prepareMountNode(rendered);
        // Defer effect flush until after caller inserts node if possible
        if (typeof queueMicrotask === 'function') {
            queueMicrotask(() => flushEffects(comp));
        } else {
            setTimeout(() => flushEffects(comp), 0);
        }
        mountNode.__xeonComponent = comp;
        return mountNode;
    }
    XeonComponent.__isXeonComponent = true;
    XeonComponent.__renderFn = renderFn;
    return XeonComponent;
}

// ── useState ─────────────────────────────────────────────────────────────

function useState(initialValue) {
    if (!_currentComponent) {
        throw new Error(
            'useState must be called inside a Xeon component function'
        );
    }
    const comp = _currentComponent;
    const idx = comp._stateIndex++;

    if (idx >= comp._states.length) {
        const resolved = typeof initialValue === 'function' ? initialValue() : initialValue;
        comp._states[idx] = new Signal(resolved);
    }

    const signal = comp._states[idx];

    const setValue = (next) => {
        const newVal = typeof next === 'function' ? next(signal.get()) : next;
        if (Object.is(newVal, signal.get())) return;
        signal.set(newVal);
        comp._rerender();
    };

    return [signal.get(), setValue];
}

// ── useEffect ────────────────────────────────────────────────────────────

function useEffect(fn, deps) {
    if (!_currentComponent) {
        throw new Error(
            'useEffect must be called inside a Xeon component function'
        );
    }
    const comp = _currentComponent;
    const idx = comp._effectIndex++;
    comp._pendingEffects.push({ idx, fn, deps });
}

// ── h() — hyperscript-style DOM creator ──────────────────────────────────

function h(tag, props, ...children) {
    // Support h(tag, ...children) when props omitted
    if (props !== null && props !== undefined && !isPlainObject(props)) {
        children = [props, ...children];
        props = null;
    }

    // Flatten children arrays and strip null / undefined / boolean
    const flatChildren = flatten(children);

    // Component function tag
    if (typeof tag === 'function') {
        const mergedProps = props ? Object.assign({}, props, { children: flatChildren }) : { children: flatChildren };
        const result = tag(mergedProps);
        return normalizeChild(result);
    }

    // Fragment
    if (tag === null || tag === 'Fragment') {
        const frag = document.createDocumentFragment();
        for (const child of flatChildren) {
            frag.appendChild(normalizeChild(child));
        }
        return frag;
    }

    const el = document.createElement(tag);

    if (props) {
        applyProps(el, props);
    }

    for (const child of flatChildren) {
        el.appendChild(normalizeChild(child));
    }

    return el;
}

function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Node);
}

function flatten(arr) {
    const result = [];
    for (const item of arr) {
        if (Array.isArray(item)) {
            result.push(...flatten(item));
        } else if (item !== null && item !== undefined && item !== false && item !== true) {
            result.push(item);
        }
    }
    return result;
}

function normalizeChild(child) {
    if (child instanceof Node) return child;
    if (typeof child === 'function') {
        const out = child();
        return normalizeChild(out);
    }
    if (child === null || child === undefined || child === false || child === true) {
        return document.createTextNode('');
    }
    return document.createTextNode(String(child));
}

const DOM_PROPS = new Set(['value', 'checked', 'selected', 'disabled']);

function applyProps(el, props) {
    for (const [key, value] of Object.entries(props)) {
        if (key === 'className' || key === 'class') {
            el.className = value == null ? '' : String(value);
        } else if (key === 'style') {
            if (isPlainObject(value)) {
                for (const [prop, val] of Object.entries(value)) {
                    if (prop.startsWith('--')) {
                        el.style.setProperty(prop, String(val));
                    } else {
                        el.style[prop] = val;
                    }
                }
            } else if (typeof value === 'string') {
                el.setAttribute('style', value);
            } else if (value === null || value === undefined || value === false) {
                el.removeAttribute('style');
            }
        } else if (key.length > 2 && key.startsWith('on') && typeof value === 'function') {
            const eventName = key.slice(2).toLowerCase();
            el.addEventListener(eventName, value);
        } else if (key === 'innerHTML') {
            el.innerHTML = value;
        } else if (key === 'textContent') {
            el.textContent = value;
        } else if (DOM_PROPS.has(key)) {
            el[key] = value;
            if (key === 'disabled' || key === 'checked' || key === 'selected') {
                if (value) {
                    el.setAttribute(key, '');
                } else {
                    el.removeAttribute(key);
                }
            }
        } else if (value === true) {
            el.setAttribute(key, '');
        } else if (value === false || value === null || value === undefined) {
            el.removeAttribute(key);
        } else {
            el.setAttribute(key, String(value));
        }
    }
}

// ── text() — create a text node ──────────────────────────────────────────

function text(value) {
    const v = typeof value === 'function' ? value() : value;
    return document.createTextNode(v == null ? '' : String(v));
}

// ── render() — mount a component tree to a container ─────────────────────

function render(vdomOrComponent, container) {
    if (!container) return;

    // Clean up any previously mounted component on this container
    if (container.__xeonRootComponent && typeof container.__xeonRootComponent._unmount === 'function') {
        container.__xeonRootComponent._unmount();
        container.__xeonRootComponent = null;
    }

    container.innerHTML = '';

    if (typeof vdomOrComponent === 'function') {
        const renderFn = vdomOrComponent.__isXeonComponent ? vdomOrComponent.__renderFn : vdomOrComponent;
        const comp = new Component(renderFn);
        comp._mountInto(container);
        container.__xeonRootComponent = comp;
    } else if (vdomOrComponent instanceof Node) {
        const comp = vdomOrComponent.__xeonComponent || null;
        if (isFragmentNode(vdomOrComponent)) {
            if (comp) {
                const startMarker = document.createComment('xeon-start');
                const endMarker = document.createComment('xeon-end');
                const wrapped = wrapFragmentWithAnchors(vdomOrComponent, startMarker, endMarker);
                comp._startMarker = startMarker;
                comp._endMarker = endMarker;
                comp._dom = startMarker;
                comp._container = container;
                container.appendChild(wrapped);
                container.__xeonRootComponent = comp;
            } else {
                container.appendChild(vdomOrComponent);
            }
        } else {
            container.appendChild(vdomOrComponent);
            if (comp) {
                comp._container = container;
                comp._dom = vdomOrComponent;
                container.__xeonRootComponent = comp;
            }
        }
    } else if (vdomOrComponent !== null && vdomOrComponent !== undefined) {
        container.appendChild(document.createTextNode(String(vdomOrComponent)));
    }
}

// ── Exports & global attachment ──────────────────────────────────────────

const XeonRuntime = { h, useState, useEffect, render, text, component, Signal };

if (typeof globalThis !== 'undefined') {
    globalThis.XeonRuntime = XeonRuntime;
}

export { h, useState, useEffect, render, text, component, Signal };

export default XeonRuntime;
