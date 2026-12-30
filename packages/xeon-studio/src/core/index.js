/**
 * @xeon/studio — Barrel export
 *
 * Re-exports the Studio Core: state container, canvas engine, and component
 * registry. Plain JavaScript ES modules. No React, no TypeScript, no build step.
 */

// State container
export { createStore } from './studio-state.js';

// Canvas engine
export { createCanvasEngine } from './canvas-engine.js';

// Component registry
export {
  registerComponent,
  getComponent,
  getComponentsByCategory,
  getAllComponents,
  getCategories,
} from './component-registry.js';
