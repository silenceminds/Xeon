/**
 * @xeon/studio — Studio State
 *
 * Observable application state container for the visual designer.
 * Plain JavaScript ES modules. No React, no TypeScript, no build step.
 *
 * State shape:
 *   {
 *     components: [{ id, type, props, children, parentId, zIndex }],
 *     selectedId: string | null,
 *     clipboard: { id, type, props, ... } | null,
 *     history: [{ components, selectedId }],
 *     historyIndex: number,
 *   }
 *
 * Each component in the tree:
 *   { id, type, props: { ...defaultProps, x, y, width, height },
 *     children: [], parentId: null, zIndex: 0 }
 */

const MAX_HISTORY = 50;

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `xeon_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createStore() {
  let state = {
    components: [],
    selectedId: null,
    clipboard: null,
    history: [],
    historyIndex: -1,
  };
  const listeners = new Set();

  const notify = () => {
    const snapshot = state;
    listeners.forEach((fn) => fn(snapshot));
  };

  // ── Internal helpers ──────────────────────────────────────────────

  function findComponent(id) {
    return state.components.find((c) => c.id === id);
  }

  function getDescendantIds(parentId) {
    const ids = [];
    const collect = (pid) => {
      state.components
        .filter((c) => c.parentId === pid)
        .forEach((c) => {
          ids.push(c.id);
          collect(c.id);
        });
    };
    collect(parentId);
    return ids;
  }

  function normalizeComponent(component) {
    return {
      id: component.id || generateId(),
      type: component.type,
      props: {
        x: 0,
        y: 0,
        width: 200,
        height: 100,
        ...(component.props || {}),
      },
      children: component.children || [],
      parentId: component.parentId ?? null,
      zIndex: component.zIndex ?? 0,
    };
  }

  /**
   * Push a snapshot of the current state onto the history stack.
   * Any future history (after a prior undo) is dropped, giving a linear
   * undo/redo model. historyIndex always points at the current state.
   */
  function saveSnapshot() {
    const snap = {
      components: deepClone(state.components),
      selectedId: state.selectedId,
    };
    state.history = state.history.slice(0, state.historyIndex + 1);
    state.history.push(snap);
    state.historyIndex += 1;
    if (state.history.length > MAX_HISTORY) {
      state.history.shift();
      state.historyIndex -= 1;
    }
  }

  function restoreSnapshot(index) {
    const snap = state.history[index];
    state.components = deepClone(snap.components);
    state.selectedId = snap.selectedId ?? null;
    state.historyIndex = index;
  }

  // Seed the initial empty state so undo/redo have a base to return to.
  saveSnapshot();

  // ── Actions ───────────────────────────────────────────────────────

  function addComponent(component) {
    const next = normalizeComponent(component);
    state.components.push(next);
    selectComponent(next.id, false);
    saveSnapshot();
    notify();
    return next;
  }

  function removeComponent(id) {
    const comp = findComponent(id);
    if (!comp) return false;
    const descendants = [id, ...getDescendantIds(id)];
    state.components = state.components.filter((c) => !descendants.includes(c.id));
    // Clear dangling parent references on remaining components
    state.components.forEach((c) => {
      if (c.parentId && !state.components.find((p) => p.id === c.parentId)) {
        c.parentId = null;
      }
    });
    if (state.selectedId && descendants.includes(state.selectedId)) {
      state.selectedId = null;
    }
    if (state.clipboard && descendants.includes(state.clipboard.id)) {
      state.clipboard = null;
    }
    saveSnapshot();
    notify();
    return true;
  }

  function updateComponent(id, updates) {
    const comp = findComponent(id);
    if (!comp) return false;
    if (updates.props) Object.assign(comp.props, updates.props);
    if (updates.zIndex !== undefined) comp.zIndex = updates.zIndex;
    if (updates.parentId !== undefined) comp.parentId = updates.parentId;
    if (updates.type !== undefined) comp.type = updates.type;
    saveSnapshot();
    notify();
    return true;
  }

  function selectComponent(id, record = false) {
    if (record) saveSnapshot();
    state.selectedId = id || null;
    notify();
  }

  function duplicateComponent(id) {
    const comp = findComponent(id);
    if (!comp) return null;
    const clone = {
      ...comp,
      id: generateId(),
      parentId: comp.parentId,
      props: {
        ...comp.props,
        x: (comp.props.x || 0) + 20,
        y: (comp.props.y || 0) + 20,
      },
      children: [],
    };
    state.components.push(clone);
    selectComponent(clone.id, false);
    saveSnapshot();
    notify();
    return clone;
  }

  function copy(id) {
    const comp = findComponent(id);
    if (!comp) return false;
    state.clipboard = deepClone(comp);
    notify();
    return true;
  }

  function paste(parentId = null) {
    if (!state.clipboard) return null;
    const clone = {
      ...state.clipboard,
      id: generateId(),
      parentId,
      props: {
        ...state.clipboard.props,
        x: (state.clipboard.props.x || 0) + 20,
        y: (state.clipboard.props.y || 0) + 20,
      },
      children: [],
    };
    state.components.push(clone);
    selectComponent(clone.id, false);
    saveSnapshot();
    notify();
    return clone;
  }

  function undo() {
    if (state.historyIndex <= 0) return false;
    restoreSnapshot(state.historyIndex - 1);
    notify();
    return true;
  }

  function redo() {
    if (state.historyIndex >= state.history.length - 1) return false;
    restoreSnapshot(state.historyIndex + 1);
    notify();
    return true;
  }

  // ── Dispatcher ────────────────────────────────────────────────────

  function dispatch(action, payload) {
    switch (action) {
      case 'ADD_COMPONENT':
        return addComponent(payload);
      case 'REMOVE_COMPONENT':
        return removeComponent(payload);
      case 'UPDATE_COMPONENT':
        return updateComponent(payload.id, payload.updates);
      case 'SELECT_COMPONENT':
        return selectComponent(payload);
      case 'DUPLICATE_COMPONENT':
        return duplicateComponent(payload);
      case 'COPY':
        return copy(payload);
      case 'PASTE':
        return paste(payload && payload.parentId);
      case 'UNDO':
        return undo();
      case 'REDO':
        return redo();
      default:
        throw new Error(`[xeon-studio] Unknown action: ${action}`);
    }
  }

  // ── Public API ────────────────────────────────────────────────────

  return {
    get state() {
      return state;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    dispatch,
    // Convenience methods
    addComponent,
    removeComponent,
    updateComponent,
    selectComponent,
    duplicateComponent,
    undo,
    redo,
    copy,
    paste,
    getComponent(id) {
      return findComponent(id);
    },
    getComponents() {
      return state.components;
    },
    getSelected() {
      return findComponent(state.selectedId);
    },
    getClipboard() {
      return state.clipboard;
    },
    canUndo() {
      return state.historyIndex > 0;
    },
    canRedo() {
      return state.historyIndex < state.history.length - 1;
    },
  };
}

export { createStore };
export default { createStore };
