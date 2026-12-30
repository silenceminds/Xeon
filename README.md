<p align="center">
  <img src="docs/assets/xeon-icon.svg" alt="Xeon Lang Logo" width="128" height="128" />
</p>

<h1 align="center">Xeon Language (<code>v2.0.0</code>)</h1>

<p align="center">
  <strong>A frontend-only UI &amp; UX programming language with a Rust compiler, pure vanilla JavaScript DOM runtime, Liquid Glass design system, interactive 3D architecture engine, 114 animations, 16 intelligent palettes, and autonomous Xeon Agents.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.0.0-000000?style=flat-square" alt="Version 2.0.0" />
  <img src="https://img.shields.io/badge/compiler-Rust-orange?style=flat-square" alt="Rust Compiler" />
  <img src="https://img.shields.io/badge/output-Vanilla%20JS-f7df1e?style=flat-square" alt="Vanilla JS" />
  <img src="https://img.shields.io/badge/components-59-6366f1?style=flat-square" alt="59 Components" />
  <img src="https://img.shields.io/badge/animations-114-06b6d4?style=flat-square" alt="114 Animations" />
  <img src="https://img.shields.io/badge/palettes-16-8b5cf6?style=flat-square" alt="16 Palettes" />
  <img src="https://img.shields.io/badge/license-Apache%202.0-blue?style=flat-square" alt="License Apache 2.0" />
</p>

---

## Highlights in `v2.0.0`

- **Rust Compiler Backend (`xeonc`)** — Fast spatial lexer, recursive-descent parser, Rust-style error pointers, automatic multi-file bundling (`src/main.xeon` → `src/layout.xeon` → `src/components/*.xeon`), import deduplication, and entry-first ordering.
- **Pure Vanilla JavaScript Output** — Zero React, zero TypeScript, zero browser build step. Emits clean ES modules with a browser-native `<script type="importmap">`.
- **59 Accessible UI Components (`@xeon/ui`)** — Layout, typography, forms, display (`Accordion`, `Carousel`, `Table`, etc.), overlays (`Modal`, `Dialog`, `Drawer`, `Tooltip`, `Toast`), navigation (`Navbar`, `Tabs`, `Breadcrumb`, `Pagination`), and feedback effects.
- **Real Liquid Glass & Glassmorphism** — `LiquidGlass`, `GlassCard`, `GlassNav`, `GlassButton`, and `PalettePicker` with Fresnel rim lighting, high-saturation backdrop blur, animated caustic sheen, and specular borders.
- **114 GPU-Accelerated Animations** — Categorized `@keyframes` library (`animations.css`), declarative `<Motion name="..." />`, and interactive `<AnimationGallery />` with click-to-replay and `prefers-reduced-motion` support.
- **16 Intelligent Color Palettes** — `aurora`, `obsidian`, `sunset`, `emerald`, `cyber`, `crystal`, `ocean`, `crimson`, `solar`, `nebula`, `mint`, `royal`, `sakura`, `sandstone`, `forest`, and `titanium` — each in dark & light modes with WCAG contrast intelligence.
- **Zero-Dependency 3D Models & Architecture Engine** — `<Scene3D />` and `<ArchStructure />` HTML5 canvas 3D rasterizer with Blinn-Phong lighting, depth sorting, drag-to-orbit, zoom, 5 materials (`liquid-glass`, `glass`, `metallic`, `solid`, `wireframe`), 8 primitives, **7 architectural presets** (`pavilion`, `skyscraper`, `arch`, `bridge`, `crystal`, `temple`, `spiral`), and custom `{ vertices, faces, color }` mesh support.
- **Autonomous Xeon Agents (`@xeon/agents`)** — Built-in **Security**, **Monitor**, **Design**, and **Performance** agents that monitor runtime health, auto-harden XSS/URL/link patterns, scan exposed secrets, recommend CSP policies, enforce accessibility defaults, and compute health/security grades (`A+`–`C`).
- **Standard Library (`@xeon/lib`)** — Zero-dependency utilities for `format`, `validation`, `storage`, `color` (WCAG contrast), `security`, and parametric 3D `arch` mesh generators.
- **Xeon Zoo (`@xeon/zoo`) & Studio (`xeon-studio`)** — **8 ready-to-use `.xeon` templates**, custom page generator, and a browser visual UI/UX designer exporting `.xeon` source and standalone HTML.

---

## Quick Start

```bash
# Build the Rust toolchain
cargo build -p xeonc

# Scaffold a new Xeon project (minimal | dashboard | landing)
./target/debug/xeonc init --template dashboard

# Compile src/main.xeon (or src/App.xeon) -> dist/
./target/debug/xeonc build

# Compile a specific .xeon file
./target/debug/xeonc build examples/dashboard.xeon

# Start the live dev server with recursive file watching & HMR
./target/debug/xeonc dev
```

Open **`http://localhost:3000/`** (or open `dist/index.html` directly via any static HTTP server).

---

## Multi-File Architecture

Split your frontend cleanly under `src/` and connect everything inside `src/layout.xeon` and `src/main.xeon`:

```xeon
// src/main.xeon
import { Layout } from "./layout";
import { Hero } from "./components/Hero";
import { Arch3DStudio } from "./components/Arch3DStudio";

component Main() {
    let [theme, setTheme] = useState("dark");
    let [palette, setPalette] = useState("aurora");

    return <Layout theme="{theme}" palette="{palette}">
        <Hero theme="{theme}" palette="{palette}" />
        <Arch3DStudio preset="pavilion" material="liquid-glass" />
    </Layout>;
}
```

```xeon
// src/layout.xeon
import { GlassNav, Text, Badge } from "@xeon/ui";

export component Layout(children, theme, palette) {
    return <div data-theme="{theme}" data-palette="{palette}">
        <GlassNav floating="true">
            <Text size="lg" weight="bold">Xeon Lang</Text>
            <Badge variant="primary">v2.0.0</Badge>
        </GlassNav>
        {children}
        <footer>Made with Xeon Language</footer>
    </div>;
}
```

---

## Project Structure

```text
Xeon/
├── assets/                     # Root brand assets
├── crates/
│   ├── xeon_lexer/             # Spatial lexer with comments, escapes & numbers
│   ├── xeon_ast/               # AST definitions (incl. UiNode::Text)
│   ├── xeon_parser/            # Recursive-descent parser & spatial diagnostics
│   ├── xeon_codegen_js/        # Vanilla JS ES module code generator
│   ├── xeon_codegen_wasm/      # Experimental WASM target stub
│   └── xeonc/                  # CLI toolchain (init, build, dev, multi-file bundler)
├── docs/                       # All documentation & icon assets
│   ├── assets/xeon-icon.svg    # Shining black X logo on white background
│   ├── ARCHITECTURE.md         # System architecture overview
│   ├── LANGUAGE_REFERENCE.md   # Full Xeon syntax & runtime reference
│   ├── UI_COMPONENTS.md        # @xeon/ui (59 components, 114 animations, 16 palettes)
│   ├── XEON_AGENTS.md          # @xeon/agents autonomous monitoring & security
│   ├── XEON_LIB.md             # @xeon/lib standard utilities & 3D arch builders
│   ├── XEON_STUDIO.md          # Visual UI/UX studio guide
│   └── XEON_ZOO.md             # Template gallery & custom page builder
├── examples/                   # Standalone example apps (dashboard, landing, premium-ui)
├── packages/
│   ├── xeon-runtime/           # Vanilla JS DOM runtime (h, useState, useEffect, render, text)
│   ├── xeon-router/            # Hash/history client-side router (Rust + JS)
│   ├── xeon-ui/                # 59 components, 114 animations, 16 palettes, Liquid Glass, 3D
│   ├── xeon-agents/            # Security, Monitor, Design & Performance agents
│   ├── xeon-lib/               # Utility & 3D geometry library
│   ├── xeon-zoo/               # 8 templates & custom page builder
│   └── xeon-studio/            # Browser visual designer
├── src/                        # Live showcase app (main.xeon, layout.xeon, components/)
├── xeon-vscode/                # VS Code syntax highlighting & language config
├── Cargo.toml
├── xeon.toml
└── LICENSE                     # Apache 2.0
```

---

## Documentation

All documentation lives inside [`docs/`](docs/README.md):

| Document | Description |
| :--- | :--- |
| [docs/README.md](docs/README.md) | Documentation index |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Compiler, runtime, multi-file bundler & package architecture |
| [docs/LANGUAGE_REFERENCE.md](docs/LANGUAGE_REFERENCE.md) | Syntax, hooks, control flow, styling, CLI & runtime API |
| [docs/UI_COMPONENTS.md](docs/UI_COMPONENTS.md) | `@xeon/ui` — 59 components, 114 animations, 16 palettes, Liquid Glass & 3D |
| [docs/XEON_AGENTS.md](docs/XEON_AGENTS.md) | `@xeon/agents` — autonomous monitor, security shield, design & perf agents |
| [docs/XEON_LIB.md](docs/XEON_LIB.md) | `@xeon/lib` — format, validation, storage, color/WCAG, security & 3D arch |
| [docs/XEON_ZOO.md](docs/XEON_ZOO.md) | `@xeon/zoo` — 8 templates & custom page code generator |
| [docs/XEON_STUDIO.md](docs/XEON_STUDIO.md) | `xeon-studio` — visual drag-and-drop UI/UX designer |

---

## Verification

```bash
cargo test --workspace
```

---

## License

Licensed under the [Apache License 2.0](LICENSE).

<p align="center"><strong>Made with Xeon Language</strong></p>
