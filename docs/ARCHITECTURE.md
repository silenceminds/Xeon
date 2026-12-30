# Xeon Language Architecture (`v2.0.0`)

Xeon is a **frontend-only** UI programming language designed around two core ideas:

1. **Systems-speed Rust compiler** (`crates/`) that parses `.xeon` components, bundles multi-file apps, and emits clean, readable ES modules.
2. **Zero-framework vanilla JavaScript ecosystem** (`packages/`) that runs natively in modern browsers with an importmap — no React, no TypeScript, no browser bundler required.

## Compilation Pipeline

```text
src/main.xeon
  ├── src/layout.xeon
  └── src/components/*.xeon
          │
          ▼
     xeon_lexer        (tokens, comments, escapes, full numbers)
          │
          ▼
     xeon_parser       (recursive descent, AST, spatial diagnostics)
          │
          ▼
   xeonc bundler       (recursive imports, dedup, entry-first ordering)
          │
          ▼
   xeon_codegen_js     (pure vanilla JS ES modules + #app mount)
          │
          ▼
   dist/
     ├── index.html          (stylesheet links + browser importmap)
     ├── bundle_App.js       (compiled app + source map)
     ├── xeon-runtime/       (@xeon/runtime)
     ├── xeon-router/        (@xeon/router)
     ├── xeon-ui/            (@xeon/ui: 59 components, globals/palettes/animations CSS)
     ├── xeon-agents/        (@xeon/agents: Security, Monitor, Design, Perf)
     ├── xeon-lib/           (@xeon/lib: format, validation, color, security, arch)
     └── xeon-zoo/           (@xeon/zoo: 8 templates + custom page builder)
```

## Workspace Layers

### Rust Crates (`crates/`)
- `xeon_lexer` — Spatial tokenizer with `//`, `/* */`, single/double strings with escapes, floats/ints, and raw balanced brace/paren readers.
- `xeon_ast` — Typed AST nodes (`ImportNode`, `ComponentNode`, `Statement`, `UiNode` including `Text`, `AttributeValue`).
- `xeon_parser` — Parses components, props, `export`, `useState`, `<If>`, `<For>`, `<Variant>`, `<style>`, fragments `<>...</>`, quoted/unquoted brace attributes, and emits Rust-style diagnostics.
- `xeon_codegen_js` — Emits `component(...)` wrapped vanilla JS functions with direct `children` forwarding, identifier component tags, quoted HTML tags, and clean prop formatting.
- `xeon_codegen_wasm` — Experimental placeholder target kept workspace-compatible.
- `xeonc` — CLI toolchain (`init`, `build`, `dev`) with TOML config parsing, minifier, source maps, importmap generation, asset copier, safe HTTP dev server, and recursive polling watcher.

### JavaScript Packages (`packages/`)
- `@xeon/runtime` — `h`, `useState` (indexed hook slots), `useEffect`, `component`, `render`, `text`, `Signal`, focus/selection preservation, and Fragment comment anchors.
- `@xeon/router` — Hash/history client-side routing (`createRouter`, `Link`, `Route`, `useRoute`).
- `@xeon/ui` — 59 accessible components, 114 GPU-accelerated CSS animations, 16 intelligent color palettes, real Liquid Glass & Glassmorphism, and interactive HTML5 canvas 3D engine (`Scene3D`, `ArchStructure`).
- `@xeon/agents` — Autonomous `Security`, `Monitor`, `Design`, and `Performance` agents with automatic hardening and live scoring.
- `@xeon/lib` — Pure JS standard utilities (`format`, `validation`, `storage`, `color`, `security`, `arch`).
- `@xeon/zoo` — 8 canonical `.xeon` templates and custom page generator with standalone preview UI.
- `xeon-studio` — Standalone browser drag-and-drop visual designer exporting `.xeon` and HTML.
