# @xeon/studio

Visual UI design platform for Xeon — drag and drop builder.

## How to Run

Serve the repository root with any static file server (an HTTP server is required for ES modules and the importmap to resolve `../xeon-runtime` and `../xeon-ui`):

```bash
# Using Python
python -m http.server 8080

# Using Node
npx serve .

# Then open:
# http://localhost:8080/packages/xeon-studio/index.html
```

No build step is required — `index.html` includes an ES module `<script type="importmap">` pointing `@xeon/runtime`, `@xeon/ui`, and `@xeon/router` directly to the local workspace packages.

## Features

- **Component palette** — browse, search, filter by category, click or drag-and-drop all 48 `@xeon/ui` components onto the live canvas
- **Property inspector** — edit component props (text, variant, size, numbers, colors, booleans, and JSON arrays) with Duplicate, Delete, Bring Forward, and Send Backward actions
- **Live canvas** — renders real `@xeon/ui` DOM elements with selection outlines, drag-to-move, and Undo/Redo history
- **Export** — export your design as:
  - `.xeon` source (`generateXeon`) aligned with Xeon component syntax (`<If>`, `<For>`, `useState`, quoted dynamic expressions)
  - Standalone HTML (`exportHTML`) using `@xeon/runtime` and `@xeon/ui`
- **Demo project** — `demo.xeon` showcases `Container`, `Grid`, `Card`, `Badge`, `Text`, `Heading`, `Button`, `Alert`, and `Modal`

## Project Structure

```text
packages/xeon-studio/
├── index.html                  # Studio shell + importmap + entry script
├── studio.js                   # ES module re-exporting initStudio
├── demo.xeon                   # Example Xeon component file
├── README.md                   # This file
└── src/
    ├── app/
    │   ├── index.js            # App shell wiring store, engine, palette, inspector, export
    │   ├── canvas-renderer.js  # Live canvas renderer with selection & drag-to-move
    │   └── store.js            # Legacy standalone store module (unused by app shell)
    ├── core/
    │   ├── index.js            # Core barrel export
    │   ├── studio-state.js     # Observable state container with undo/redo history
    │   ├── canvas-engine.js    # Tree builder, positioning, and z-index operations
    │   └── component-registry.js # Metadata & prop schemas for all 48 @xeon/ui components
    ├── ui/
    │   ├── palette/            # Left sidebar component palette & draggable cards
    │   └── inspector/          # Right sidebar property inspector & typed editors
    └── export/
        ├── index.js            # Export barrel (ES modules)
        ├── xeon-generator.js   # Component tree → .xeon source code
        └── html-export.js      # Component tree → runnable HTML document
```

## License

Apache-2.0
