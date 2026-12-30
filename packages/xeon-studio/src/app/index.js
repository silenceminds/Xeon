/**
 * Xeon Studio — Visual UI Design Platform
 *
 * Application shell that wires together:
 *   • Studio Core (store, canvas engine, component registry)
 *   • Component Palette (left sidebar, click & drag-and-drop)
 *   • Canvas (center, live rendering of @xeon/ui components)
 *   • Property Inspector (right sidebar, prop editing)
 *   • Code Generator (.xeon source + standalone HTML export)
 */

import {
  createStore,
  createCanvasEngine,
  getAllComponents,
  getComponent,
} from '../core/index.js';
import { createPalette } from '../ui/palette/index.js';
import { createInspector } from '../ui/inspector/index.js';
import { generateXeon, exportHTML } from '../export/index.js';
import { renderCanvas } from './canvas-renderer.js';

/** Mount the studio shell into the given DOM element. */
export function initStudio(root) {
  if (!root) {
    console.error('[xeon-studio] initStudio: no root element provided');
    return;
  }

  const canvas = root.querySelector('#canvas');
  const paletteContainer = root.querySelector('#palette');
  const inspectorContainer = root.querySelector('#inspector-panel');

  if (!canvas || !paletteContainer || !inspectorContainer) {
    console.error('[xeon-studio] Missing required DOM elements (#canvas, #palette, #inspector-panel)');
    return;
  }

  // ── Initialize core ────────────────────────────────────────────────
  const store = createStore();
  const engine = createCanvasEngine(store);
  const registryApi = {
    getAll: getAllComponents,
    get: getComponent,
  };

  // ── Render loop ────────────────────────────────────────────────────
  function renderAll() {
    const tree = engine.getComponentTree();
    renderCanvas(tree, canvas, {
      selectedId: store.state.selectedId,
      onSelect: (id) => store.selectComponent(id),
      onMove: (id, dx, dy) => engine.moveComponent(id, dx, dy),
    });

    if (btnUndo) btnUndo.disabled = !store.canUndo();
    if (btnRedo) btnRedo.disabled = !store.canRedo();
  }

  store.subscribe(renderAll);

  // ── Palette: mount in left sidebar (expects an array of entries) ───
  const palettePanel = createPalette(store, getAllComponents());
  paletteContainer.innerHTML = '';
  paletteContainer.appendChild(palettePanel);

  // ── Inspector: mount in right sidebar ──────────────────────────────
  const inspectorPanel = createInspector(store, registryApi);
  inspectorContainer.innerHTML = '';
  inspectorContainer.appendChild(inspectorPanel);

  // ── Canvas drag-and-drop & deselect ────────────────────────────────
  canvas.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    canvas.classList.add('is-drag-over');
  });

  canvas.addEventListener('dragleave', (e) => {
    if (e.target === canvas) canvas.classList.remove('is-drag-over');
  });

  canvas.addEventListener('drop', (e) => {
    e.preventDefault();
    canvas.classList.remove('is-drag-over');
    const type = e.dataTransfer ? e.dataTransfer.getData('application/xeon-component') : '';
    if (!type) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.round(e.clientX - rect.left - 40));
    const y = Math.max(0, Math.round(e.clientY - rect.top - 20));
    engine.addComponentAt(type, x, y, null);
  });

  canvas.addEventListener('click', (e) => {
    if (e.target === canvas) {
      store.selectComponent(null);
    }
  });

  // ── Header actions ─────────────────────────────────────────────────
  const btnUndo = root.querySelector('#btn-undo');
  const btnRedo = root.querySelector('#btn-redo');
  const btnExportXeon = root.querySelector('#btn-export-xeon');
  const btnExportHtml = root.querySelector('#btn-export-html');
  const btnAddContainer = root.querySelector('#btn-add-container');
  const btnAddText = root.querySelector('#btn-add-text');
  const btnAddButton = root.querySelector('#btn-add-button');
  const btnAddCard = root.querySelector('#btn-add-card');

  if (btnUndo) btnUndo.addEventListener('click', () => store.undo());
  if (btnRedo) btnRedo.addEventListener('click', () => store.redo());

  if (btnExportXeon) {
    btnExportXeon.addEventListener('click', () => {
      const tree = engine.getComponentTree();
      const xeon = generateXeon(tree, { componentName: 'App' });
      download('design.xeon', xeon, 'text/plain;charset=utf-8');
    });
  }

  if (btnExportHtml) {
    btnExportHtml.addEventListener('click', () => {
      const tree = engine.getComponentTree();
      const html = exportHTML(tree, { componentName: 'App', title: 'Exported with Xeon Studio' });
      download('design.html', html, 'text/html;charset=utf-8');
    });
  }

  function quickAdd(type) {
    engine.addComponentAt(type, 0, 0, null);
  }

  if (btnAddContainer) btnAddContainer.addEventListener('click', () => quickAdd('Container'));
  if (btnAddText) btnAddText.addEventListener('click', () => quickAdd('Text'));
  if (btnAddButton) btnAddButton.addEventListener('click', () => quickAdd('Button'));
  if (btnAddCard) btnAddCard.addEventListener('click', () => quickAdd('Card'));

  // ── Initial render ─────────────────────────────────────────────────
  renderAll();

  return { store, engine };
}

/**
 * Trigger a file download.
 */
function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default { initStudio };
