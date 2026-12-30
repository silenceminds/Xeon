/**
 * @xeon/studio — Canvas Engine
 *
 * Drag & drop canvas logic for the visual designer.
 * Operates on the studio store's component state.
 * Plain JavaScript ES modules. No React, no TypeScript, no build step.
 *
 * Coordinate system: every component carries x, y, width, height props.
 */

import { getComponent as getRegistryComponent } from './component-registry.js';

const DEFAULT_SIZE = { width: 200, height: 100 };

function createCanvasEngine(store) {
  // ── Queries ───────────────────────────────────────────────────────

  /**
   * Returns the component tree nested by parentId, sorted by zIndex.
   * Roots (parentId === null) form the top level.
   */
  function getComponentTree() {
    const components = store.getComponents();
    const byId = new Map();
    components.forEach((c) => byId.set(c.id, c));

    const childrenMap = new Map();
    components.forEach((c) => {
      if (!childrenMap.has(c.id)) childrenMap.set(c.id, []);
    });

    const roots = [];
    components.forEach((c) => {
      if (c.parentId && byId.has(c.parentId)) {
        if (!childrenMap.has(c.parentId)) childrenMap.set(c.parentId, []);
        childrenMap.get(c.parentId).push(c);
      } else {
        roots.push(c);
      }
    });

    const sortByZIndex = (a, b) => (a.zIndex || 0) - (b.zIndex || 0);

    const build = (component) => {
      const kids = (childrenMap.get(component.id) || [])
        .slice()
        .sort(sortByZIndex)
        .map(build);
      return { ...component, children: kids };
    };

    return roots.slice().sort(sortByZIndex).map(build);
  }

  function getComponentById(id) {
    return store.getComponent(id);
  }

  // ── Mutations ─────────────────────────────────────────────────────

  function nextZIndex(parentId) {
    const siblings = store.getComponents().filter((c) => c.parentId === parentId);
    if (siblings.length === 0) return 0;
    return Math.max(...siblings.map((c) => c.zIndex || 0)) + 1;
  }

  /**
   * Add a component of the given type at canvas position (x, y),
   * optionally nested under parentId. Merges registry defaultProps.
   */
  function addComponentAt(type, x, y, parentId = null) {
    const meta = getRegistryComponent(type);
    const defaults = meta ? meta.defaultProps : {};
    const props = {
      ...DEFAULT_SIZE,
      ...defaults,
      x: x || 0,
      y: y || 0,
    };
    if (parentId && !store.getComponent(parentId)) {
      parentId = null;
    }
    return store.addComponent({ type, props, parentId, zIndex: nextZIndex(parentId) });
  }

  /**
   * Drag move: offset the component's x/y by (dx, dy).
   */
  function moveComponent(id, dx, dy) {
    const comp = store.getComponent(id);
    if (!comp) return false;
    const nx = (comp.props.x || 0) + dx;
    const ny = (comp.props.y || 0) + dy;
    return store.updateComponent(id, { props: { x: nx, y: ny } });
  }

  function setZIndex(id, zIndex) {
    return store.updateComponent(id, { zIndex });
  }

  // ── Helpers ───────────────────────────────────────────────────────

  /**
   * Calculate the position/size bounding box of a component from its props.
   */
  function getBoundingBox(component) {
    const p = component.props || {};
    const x = p.x || 0;
    const y = p.y || 0;
    const width = p.width || 0;
    const height = p.height || 0;
    return {
      x,
      y,
      width,
      height,
      left: x,
      top: y,
      right: x + width,
      bottom: y + height,
    };
  }

  return {
    getComponentTree,
    getComponentById,
    addComponentAt,
    moveComponent,
    setZIndex,
    getBoundingBox,
  };
}

export { createCanvasEngine };
export default { createCanvasEngine };
