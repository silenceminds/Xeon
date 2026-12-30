# @xeon/ui

Vanilla JavaScript UI component library for **Xeon** — 50 accessible, responsive, themed components powered by CSS custom properties. No React required.

## Installation & Styles

Include the stylesheet once in your app:

```html
<link rel="stylesheet" href="./node_modules/@xeon/ui/dist/styles.css" />
```

Or import it in a bundler:

```js
import "@xeon/ui/styles.css";
```

If `styles.css` isn't loaded yet, `src/xeon-ui.js` injects a fallback token set automatically without overriding an existing `data-theme`.

## Design System & Theming

- Single canonical token set in `src/styles/globals.css` (`--xeon-*`), with `--xeon-color-*` aliases for backwards compatibility.
- Full light/dark mode support via `[data-theme="dark"]`, `[data-theme="light"]`, and `@media (prefers-color-scheme: dark)` fallback.
- Visible keyboard `:focus-visible` rings, semantic ARIA roles/attributes, Escape-to-close overlays, and `prefers-reduced-motion` support.

## Component Index (50 components)

| Category | Components |
|---|---|
| Layout (8) | `Container`, `Stack`, `Grid`, `Flex`, `Section`, `Divider`, `Spacer`, `Box` |
| Typography (5) | `Text`, `Heading`, `Paragraph`, `Label`, `Caption` |
| Forms (8) | `Input`, `Button`, `Checkbox`, `Switch`, `Select`, `Textarea`, `Radio`, `Form` |
| Display (9) | `Card`, `Badge`, `Avatar`, `Image`, `List`, `Table`, `Skeleton`, `Accordion`, `Carousel` |
| Overlays (6) | `Modal`, `Dialog`, `Tooltip`, `Toast`, `Popover`, `Drawer` |
| Navigation (7) | `Navbar`, `Sidebar`, `Tabs`, `Breadcrumb`, `Pagination`, `Link`, `Menu` |
| Feedback & Effects (7) | `Alert`, `Progress`, `Spinner`, `GlassPanel`, `GradientBackground`, `BlurBackdrop`, `Glow` |

Runtime helpers re-exported from `@xeon/runtime`: `h`, `useState`, `render`, `text`.

## Prop & Event Conventions

Components accept both Xeon-native and standard JS naming:
- Styling: `class` or `className`, `style` (object or string)
- Button clicks: `action`, `onClick`, or `onclick`
- Inputs/controls: `onInput`/`oninput`, `onChange`/`onchange`
- Forms: `onSubmit`/`onsubmit`, `action`
- Overlays: `onClose`/`onclose`, optional `title`

## Build

```bash
cd packages/xeon-ui
npm run build
```

Outputs:
- `dist/xeon-ui.esm.js` — bundled ESM build
- `dist/xeon-ui.js` — UMD/IIFE build
- `dist/styles.css` — unified design tokens + all component styles
- `dist/xeon-ui.d.ts` — TypeScript declarations for all 50 components

> **Note:** Legacy React/TSX files (`src/index.ts`, `tsconfig.json`, `vite.config.ts`, `src/components/*/*.tsx`) remain in the repo temporarily until approved for removal.

## License

Apache-2.0 — see the Xeon repository `LICENSE`.
