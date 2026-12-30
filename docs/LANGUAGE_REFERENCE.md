# Xeon Language & Toolchain Reference (v0.1.0)

Xeon is a frontend UI programming language with a **Rust compiler backend** that compiles `.xeon` component files directly into **plain vanilla JavaScript** — zero React, zero TypeScript in output, and direct DOM manipulation via `@xeon/runtime` and `@xeon/ui`.

---

## CLI Toolchain Commands

| Command | Description |
| :--- | :--- |
| `xeonc init` | Scaffolds a new Xeon workspace (`xeon.toml`, `src/App.xeon`, and `XEON_DOCS.md`). |
| `xeonc build` | Compiles your `.xeon` source files into plain vanilla JavaScript and `index.html` (with an importmap) inside `dist/`. |
| `xeonc dev` | Compiles the project for local development (re-run `xeonc dev` or `xeonc build` to rebuild after edits). |
| `--target=wasm` | Optional build flag targeting the experimental `xeon_codegen_wasm` crate (in progress). |

---

## Language Syntax & Features

### 1. Component Declaration

Every Xeon file defines UI components using the `component` keyword:

```xeon
component App() {
    return <Container layout="flex">
        <Text>Hello Xeon</Text>
    </Container>;
}
```

### 2. Module Imports

Import UI components from `@xeon/ui`:

```xeon
import { Container, Text, Button, Card, Badge } from "@xeon/ui";
```

When compiled, `dist/index.html` includes a `<script type="importmap">` so `@xeon/runtime` and `@xeon/ui` resolve directly in modern browsers without a separate bundler.

### 3. Reactive State Hooks

Manage local component state with `useState(initialValue)`. It returns a `[value, setValue]` tuple where `value` is the plain current value and `setValue` triggers a component re-render:

```xeon
let [theme, setTheme] = useState("dark");
let [count, setCount] = useState(0);
let [items, setItems] = useState(["Alpha", "Beta"]);
```

### 4. Event Handlers & Closures

Interactivity uses quoted-brace inline arrow functions. `Button` supports both `action` and `onClick`:

```xeon
<Button variant="primary" action="{() => setTheme(theme === 'dark' ? 'light' : 'dark')}">
    Toggle Theme
</Button>

<Button variant="secondary" onClick="{() => setCount(count + 1)}">
    Increment
</Button>
```

### 5. Quoted-Brace Attributes

Dynamic expressions, objects, arrays, and callbacks in attributes use quoted braces (`attr="{...}"`):

```xeon
<Container layout="flex" style="{ color: '#0f172a', padding: '16px', gap: '12px' }">
    <Button variant="primary" action="{() => setOpen(true)}">Open</Button>
    <Modal open="{open}" onClose="{() => setOpen(false)}" title="Details">
        <Text>Modal content</Text>
    </Modal>
</Container>
```

### 6. Variants & Inline Styling

Components support semantic `variant` props (such as `"primary"`, `"secondary"`, `"ghost"`, `"danger"`, `"elevated"`, `"outlined"`, `"filled"`) and CSS design tokens defined in `globals.css`.

You can also embed CSS directly in a component using `<style>`:

```xeon
<style>
    .custom-badge {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 9999px;
        background: #eef2ff;
        color: #4338ca;
    }
</style>
<Text class="custom-badge">Styled</Text>
```

### 7. Native Control Flow

#### Conditionals (`<If>`)

```xeon
<If condition="{isLoading}">
    <Text>Loading data...</Text>
</If>
```

#### Loops (`<For>`)

```xeon
<For as="item" each="{items}">
    <Button action="{() => console.log(item)}">{item}</Button>
</For>
```

### 8. Fragments

Group multiple sibling elements without an extra wrapper DOM node using `<>...</>`:

```xeon
<>
    <Heading level="h1">Title</Heading>
    <Text>Subtitle</Text>
</>
```

### 9. Comments

Both single-line and block comments are supported:

```xeon
// Single-line comment
/* Multi-line
   block comment */
```

---

## Runtime API (`@xeon/runtime`)

Compiled `.xeon` files run on a lightweight vanilla JavaScript runtime that exports:

| Function | Signature | Purpose |
| :--- | :--- | :--- |
| `h` | `h(tag, props, ...children)` | Creates DOM elements or invokes component functions with normalized children and event listeners. |
| `useState` | `useState(initialValue)` | Declares reactive component state and returns `[value, setValue]`. |
| `useEffect` | `useEffect(fn, deps)` | Runs side effects after render when dependencies change. |
| `render` | `render(componentOrNode, container)` | Mounts a Xeon component tree into a DOM container element. |
| `text` | `text(value)` | Creates a DOM `Text` node from an expression or value. |
| `component` | `component(renderFn)` | Wraps a component function so hooks and re-renders are scoped to that component instance. |

---

## `@xeon/ui` Component Library

`@xeon/ui` provides **50 vanilla JavaScript UI components** styled with CSS custom properties (`globals.css`), including dark mode via `data-theme="dark"`:

- **Layout:** `Container`, `Stack`, `Grid`, `Flex`, `Section`, `Divider`, `Spacer`, `Box`
- **Typography:** `Text`, `Heading`, `Paragraph`, `Label`, `Caption`
- **Forms & Actions:** `Input`, `Button`, `Checkbox`, `Switch`, `Select`, `Textarea`, `Radio`, `Form`
- **Data Display:** `Card`, `Badge`, `Avatar`, `Image`, `List`, `Table`, `Skeleton`, `Accordion`, `Carousel`
- **Overlays:** `Modal`, `Dialog`, `Tooltip`, `Toast`, `Popover`, `Drawer`
- **Navigation:** `Navbar`, `Sidebar`, `Tabs`, `Breadcrumb`, `Pagination`, `Link`, `Menu`
- **Feedback & Effects:** `Alert`, `Progress`, `Spinner`, `GlassPanel`, `GradientBackground`, `BlurBackdrop`, `Glow`

---

## Production Diagnostics

Xeon uses a spatial lexer and recursive-descent parser with Rust-style error diagnostics. When a syntax error occurs (such as a mismatched closing tag like `</Containers>`), `xeonc` halts compilation and reports the file name, line, and column of the error.
