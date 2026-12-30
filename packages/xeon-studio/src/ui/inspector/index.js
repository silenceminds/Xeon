/**
 * @xeon/studio — Property Inspector barrel export
 *
 * Exports the inspector panel factory and every individual property editor.
 *
 *   import { createInspector } from '@xeon/studio/ui/inspector';
 *   // or
 *   import { createInspector, createTextEditor, createColorEditor, ... } from '@xeon/studio/ui/inspector';
 */

export { createInspector } from './inspector.js';

export {
    createTextEditor,
    createNumberEditor,
    createColorEditor,
    createBooleanEditor,
    createSelectEditor,
    createJsonEditor,
    createEditorForType,
} from './prop-editor.js';
