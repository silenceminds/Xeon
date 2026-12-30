/**
 * @xeon/studio — Component Palette barrel export
 * 
 *   import { createPalette, createPaletteItem } from '@xeon/studio/ui/palette';
 *   // or
 *   import palette from '@xeon/studio/ui/palette';
 *   palette.createPalette(store, registry)
 */

export { createPalette } from './palette.js';
export { createPaletteItem } from './palette-item.js';
export { PALETTE_CATEGORIES, CATEGORY_COLORS } from './palette.js';

export default { createPalette, createPaletteItem };
