/**
 * @xeon/studio — .xeon source code generator (ES module)
 *
 * Converts a visual component tree (from the Xeon Studio store) into
 * .xeon source code that can be compiled by the Xeon Rust compiler.
 *
 * Tree node shape:
 *   {
 *     type: string,        // component name, e.g. "Container", "Text", "Button"
 *     id?: string,         // internal component id (omitted unless includeId)
 *     props?: Record<string, any>,
 *     children?: Node[],
 *     text?: string,       // static leaf text content
 *
 *     // Dynamic state (useState) declarations
 *     state?: StateDeclaration[],
 *
 *     // Conditional / loop markers (also available as node.type === "If"/"For")
 *     condition?: string,  // expression -> <If condition="{expr}">
 *     for?: ForDeclaration // -> <For items="{expr}" item="name">
 *   }
 *
 *   StateDeclaration = { name: string, setName?: string, initial: any }
 *   ForDeclaration   = { items: string, item: string, key?: string }
 *
 * Special node types "If" and "For" may be used as node.type.
 *
 * Usage:
 *   const { generateXeon } = require("./xeon-generator");
 *   const source = generateXeon(rootTree, { componentName: "App" });
 */

// ──────────────────────────── defaults ────────────────────────────

const DEFAULT_OPTIONS = {
  componentName: "App",
  indent: 4,                // spaces per indentation level
  includeId: false,         // emit internal component ids as `id` attributes
  semicolon: true,
};

// ──────────────────────────── constants ────────────────────────────

// Internal / studio-only props that never become XML attributes.
const INTERNAL_PROPS = new Set([
  "type", "id", "key", "children", "text", "state",
  "condition", "for", "slot",
]);

// Geometry props (x, y, width, height, …) become inline style instead of attrs.
const GEOMETRY_PROPS = {
  x: "left",
  y: "top",
  width: "width",
  height: "height",
  left: "left",
  top: "top",
  right: "right",
  bottom: "bottom",
};

// A dynamic expression is already wrapped in braces: "{...}"
const DYNAMIC_EXPR = /^\s*\{([\s\S]*)\}\s*$/;

// ──────────────────────────── formatting helpers ────────────────────────────

function indentSize(options) {
  return Math.max(0, Number(options.indent) || 4);
}

function ind(depth, size) {
  return " ".repeat(depth * size);
}

function escapeXml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeJsString(s) {
  return String(s)
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t");
}

/**
 * Serialize a JS value into source-faithful text for embedding in braces.
 * Strings are single-quoted, object keys are unquoted when possible:
 *   { gap: '1rem', padding: '1rem' }
 */
function serializeJsValue(value) {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return "'" + escapeJsString(value) + "'";
  if (Array.isArray(value)) {
    return "[" + value.map(serializeJsValue).join(", ") + "]";
  }
  if (typeof value === "object") {
    const entries = Object.entries(value).map(([k, v]) => {
      const keyStr = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
      return keyStr + ": " + serializeJsValue(v);
    });
    return "{" + entries.join(", ") + "}";
  }
  return String(value);
}

function isDynamic(value) {
  return typeof value === "string" && DYNAMIC_EXPR.test(value);
}

function extractDynamic(value) {
  const m = String(value).match(DYNAMIC_EXPR);
  return m ? m[1].trim() : null;
}

// ──────────────────────────── style ────────────────────────────

function buildStyleObject(node) {
  const props = node.props || {};
  const style = {};

  // Existing style prop: dynamic expressions cannot be merged safely.
  if (props.style !== undefined && props.style !== null) {
    if (isDynamic(props.style)) {
      return { dynamic: extractDynamic(props.style) };
    }
    if (typeof props.style === "string") {
      style.cssText = props.style;
    } else if (typeof props.style === "object" && !Array.isArray(props.style)) {
      Object.assign(style, props.style);
    }
  }

  // Geometry props (x, y, width, height, …) become inline style.
  for (const [src, css] of Object.entries(GEOMETRY_PROPS)) {
    if (props[src] !== undefined && props[src] !== null) {
      style[css] = props[src];
    }
  }

  if (Object.keys(style).length === 0) return null;
  return style;
}

function serializeStyle(style) {
  if (style.dynamic) return "{" + style.dynamic + "}";
  const parts = Object.entries(style).map(([k, v]) => {
    const camel = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    return camel + ": " + serializeJsValue(v);
  });
  return "{" + parts.join(", ") + "}";
}

// ──────────────────────────── props → XML attributes ────────────────────────────

function serializeProp(key, value) {
  if (INTERNAL_PROPS.has(key)) return null;
  if (value === undefined || value === null) return null;
  if (value === true) return key; // minimized boolean attribute
  if (value === false) return null;

  if (isDynamic(value)) {
    return key + '="' + escapeXml(value) + '"';
  }

  if (typeof value === "object") {
    return key + '="' + escapeXml(serializeJsValue(value)) + '"';
  }

  return key + '="' + escapeXml(String(value)) + '"';
}

// ──────────────────────────── state collection ────────────────────────────

const EXPR_REGEX = /\{([\s\S]*?)\}/g;
const IDENT_REGEX = /[A-Za-z_$][A-Za-z0-9_$]*/g;

const GLOBALS = new Set([
  "Math", "JSON", "Array", "Object", "String", "Number", "Boolean", "Date",
  "parseInt", "parseFloat", "isNaN", "isFinite", "encodeURI", "encodeURIComponent",
  "decodeURI", "decodeURIComponent", "console", "setTimeout", "setInterval",
  "clearTimeout", "clearInterval", "true", "false", "null", "undefined",
  "useState", "h", "render", "text", "component",
]);

function collectReferencedIds(text) {
  const ids = new Set();
  if (typeof text !== "string") return ids;
  EXPR_REGEX.lastIndex = 0;
  let m;
  while ((m = EXPR_REGEX.exec(text)) !== null) {
    IDENT_REGEX.lastIndex = 0;
    let im;
    while ((im = IDENT_REGEX.exec(m[1])) !== null) {
      ids.add(im[0]);
    }
  }
  return ids;
}

function defaultInitialFor(name) {
  const lower = String(name).toLowerCase();
  if (lower.includes("open") || lower.includes("show") || lower.includes("visible")) return false;
  if (lower.includes("count") || lower.includes("total") || lower.includes("index")) return 0;
  if (lower.includes("active") || lower.includes("selected")) return 0;
  if (lower.includes("theme")) return "'dark'";
  if (lower.includes("loading")) return false;
  if (lower.includes("disabled")) return false;
  if (lower.includes("checked")) return false;
  return undefined;
}

function isSetter(name) {
  return /^set[A-Z]/.test(String(name));
}

/**
 * Gather every useState declaration reachable from `node`.
 * Explicit `node.state` declarations win; any other identifier referenced
 * inside {...} expressions (that isn't a global or a setter) is declared
 * with a sensible default initial value.
 */
function collectState(node, stateMap, skipIds) {
  if (!node || typeof node !== "object") return;
  skipIds = skipIds || new Set();

  if (Array.isArray(node.state)) {
    for (const decl of node.state) {
      if (!decl || !decl.name) continue;
      if (skipIds.has(decl.name)) continue;
      if (stateMap.has(decl.name)) continue;
      stateMap.set(decl.name, {
        name: decl.name,
        setName: decl.setName || "set" + decl.name.charAt(0).toUpperCase() + decl.name.slice(1),
        initial: decl.initial,
      });
    }
  }

  const props = node.props || {};
  const scanExprs = (val) => {
    for (const id of collectReferencedIds(val)) {
      if (skipIds.has(id)) continue;
      if (GLOBALS.has(id) || isSetter(id) || stateMap.has(id)) continue;
      stateMap.set(id, {
        name: id,
        setName: "set" + id.charAt(0).toUpperCase() + id.slice(1),
        initial: defaultInitialFor(id),
      });
    }
  };

  for (const [key, value] of Object.entries(props)) {
    if (INTERNAL_PROPS.has(key)) continue;
    scanExprs(value);
  }
  if (typeof node.text === "string") {
    scanExprs(node.text);
  }
  if (typeof props.text === "string") {
    scanExprs(props.text);
  }

  // Loop item variables are scoped to a <For>'s children and must not be
  // declared as useState.
  let childSkip = skipIds;
  if (node.type === "For" || node.for) {
    const forDecl = node.for || {};
    const item =
      (node.props && node.props.item !== undefined ? node.props.item : forDecl.item) || "item";
    childSkip = new Set(skipIds);
    childSkip.add(item);
  }

  if (Array.isArray(node.children)) {
    for (const child of node.children) collectState(child, stateMap, childSkip);
  }
}

function collectTypes(node, types) {
  if (!node || typeof node !== "object") return;
  const t = node.type;
  if (t && t !== "If" && t !== "For" && t !== "text" && t !== "fragment") {
    types.add(t);
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) collectTypes(child, types);
  }
}

// ──────────────────────────── JSX-like generation ────────────────────────────

// Child part shapes:
//   { kind: "element", html: string }
//   { kind: "text",  value: string, dynamic: boolean }

function collectChildPartsInto(node, depth, ctx, parts) {
  parts.push({ kind: "element", html: generateNode(node, depth, ctx) });
}

function collectChildParts(node, depth, ctx) {
  const parts = [];

  const textContent = node.text !== undefined && node.text !== null
    ? node.text
    : (node.props && node.props.text !== undefined && node.props.text !== null
      ? node.props.text
      : undefined);

  if (textContent !== undefined) {
    const str = String(textContent);
    parts.push({ kind: "text", value: str, dynamic: isDynamic(str) });
  }

  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      if (!child) continue;
      if (child.type === "fragment") {
        if (child.text !== undefined && child.text !== null) {
          parts.push({ kind: "text", value: String(child.text), dynamic: isDynamic(child.text) });
        }
        if (Array.isArray(child.children)) {
          for (const gc of child.children) {
            collectChildPartsInto(gc, depth + 1, ctx, parts);
          }
        }
      } else if (child.type === "text") {
        parts.push({
          kind: "text",
          value: String(child.text !== undefined ? child.text : ""),
          dynamic: false,
        });
      } else {
        collectChildPartsInto(child, depth + 1, ctx, parts);
      }
    }
  }

  return parts;
}

function generateNode(node, depth, ctx) {
  if (!node) return "";

  const size = ctx.options.indent;

  // Plain text leaf.
  if (node.type === "text") {
    return escapeXml(String(node.text !== undefined ? node.text : ""));
  }

  // ─── Conditional marker: <If condition="{expr}">…</If> ───
  if (node.type === "If" || node.condition) {
    const condition = (node.props && node.props.condition !== undefined)
      ? node.props.condition : node.condition;
    const expr = extractDynamic(condition) || condition || "";
    const attrsStr = ' condition="{' + escapeXml(expr) + '}"';
    const parts = collectChildParts(node, depth, ctx);
    return renderElement("If", attrsStr, parts, depth, ctx);
  }

  // ─── Loop marker: <For items="{expr}" item="name">…</For> ───
  if (node.type === "For" || node.for) {
    const forDecl = node.for || {};
    const props = node.props || {};
    const items = props.items !== undefined ? props.items : forDecl.items;
    const item = props.item !== undefined ? props.item : (forDecl.item || "item");
    const key = props.key !== undefined ? props.key : forDecl.key;
    const itemExpr = extractDynamic(items) || items || "";
    let attrsStr = ' items="{' + escapeXml(itemExpr) + '}" item="' + escapeXml(String(item)) + '"';
    if (key != null) {
      const keyExpr = extractDynamic(key) || key;
      attrsStr += ' key="{' + escapeXml(keyExpr) + '}"';
    }
    const parts = collectChildParts(node, depth, ctx);
    return renderElement("For", attrsStr, parts, depth, ctx);
  }

  // ─── Regular component element ───
  const tag = node.type || "div";
  const props = node.props || {};
  const attrs = [];

  const style = buildStyleObject(node);
  if (style) attrs.push('style="' + escapeXml(serializeStyle(style)) + '"');

  const propKeys = Object.keys(props);
  for (const key of propKeys) {
    if (key === "style") continue; // handled via buildStyleObject above
    const attr = serializeProp(key, props[key]);
    if (attr) attrs.push(attr);
  }

  if (ctx.options.includeId && node.id) {
    attrs.push('id="' + escapeXml(String(node.id)) + '"');
  }

  const attrsStr = attrs.length ? " " + attrs.join(" ") : "";
  const parts = collectChildParts(node, depth, ctx);

  return renderElement(tag, attrsStr, parts, depth, ctx);
}

function renderElement(tag, attrsStr, parts, depth, ctx) {
  const size = ctx.options.indent;
  const openTag = "<" + tag + attrsStr + ">";
  const closeTag = "</" + tag + ">";

  if (parts.length === 0) {
    // Self-closing tag, e.g. <Button ... />
    return "<" + tag + attrsStr + " />";
  }

  const elements = parts.filter((p) => p.kind === "element");
  const texts = parts.filter((p) => p.kind === "text");

  // Single dynamic expression child → inline: <Text>{count}</Text>
  if (elements.length === 0 && texts.length === 1 && texts[0].dynamic) {
    return openTag + texts[0].value + closeTag;
  }

  // Static text only → single-line if short & single line, otherwise indented.
  if (elements.length === 0 && texts.length === 1 && !texts[0].value.includes("\n")) {
    return openTag + escapeXml(texts[0].value) + closeTag;
  }

  if (elements.length === 0 && texts.length >= 1) {
    let inner = "\n";
    for (const t of texts) {
      inner += ind(depth + 1, size) + (t.dynamic ? t.value : escapeXml(t.value)) + "\n";
    }
    inner += ind(depth, size);
    return openTag + inner + closeTag;
  }

  // Has element children (possibly mixed with text) → multiline.
  let inner = "\n";
  for (const p of parts) {
    if (p.kind === "text") {
      inner += ind(depth + 1, size) + (p.dynamic ? p.value : escapeXml(p.value)) + "\n";
    } else {
      inner += ind(depth + 1, size) + p.html + "\n";
    }
  }
  inner += ind(depth, size);
  return openTag + inner + closeTag;
}

// ──────────────────────────── public API ────────────────────────────

function serializeUseState(decl) {
  const init = decl.initial === undefined ? "undefined" : serializeJsValue(decl.initial);
  return "let [" + decl.name + ", " + decl.setName + "] = useState(" + init + ");";
}

/**
 * Generate .xeon source code from a visual component tree.
 *
 * @param {Object|Array} componentTree - root node (or array of root nodes)
 * @param {Object} [options]
 * @param {string} [options.componentName="App"]
 * @param {number} [options.indent=4]
 * @param {boolean} [options.includeId=false]
 * @param {boolean} [options.semicolon=true]
 * @returns {string}
 */
function generateXeon(componentTree, options) {
  const opts = Object.assign({}, DEFAULT_OPTIONS, options);
  const size = indentSize(opts);
  const ctx = {
    options: {
      componentName: opts.componentName,
      indent: size,
      includeId: !!opts.includeId,
      semicolon: !!opts.semicolon,
    },
  };

  const types = new Set();
  const stateMap = new Map();

  const roots = Array.isArray(componentTree) ? componentTree : [componentTree];
  for (const root of roots) {
    collectTypes(root, types);
    collectState(root, stateMap);
  }

  const validRoots = roots.filter(Boolean);
  if (validRoots.length !== 1) {
    types.add("Container");
  }
  const componentTypes = [...types].sort();
  let out = "";

  // Import statement for all used @xeon/ui components.
  if (componentTypes.length > 0) {
    out += "import { " + componentTypes.join(", ") + " } from \"@xeon/ui\";\n\n";
  }

  // Component wrapper.
  out += "component " + opts.componentName + "() {\n";

  // useState declarations.
  const stateDecls = [...stateMap.values()];
  if (stateDecls.length > 0) {
    for (const decl of stateDecls) {
      out += ind(1, size) + serializeUseState(decl) + "\n";
    }
    out += "\n";
  }

  // Returned JSX-like tree.
  let body;
  if (validRoots.length === 0) {
    body = "<Container />";
  } else if (validRoots.length === 1) {
    body = generateNode(validRoots[0], 1, ctx);
  } else {
    body = validRoots.map((root) => generateNode(root, 2, ctx)).join("\n" + ind(2, size));
    body = "<Container>\n" + ind(2, size) + body + "\n" + ind(1, size) + "</Container>";
  }
  out += ind(1, size) + "return " + body;
  if (opts.semicolon) out += ";";
  out += "\n";
  out += "}\n";

  return out;
}

// Expose helpers for consumers (e.g. the HTML exporter).
export {
  generateXeon,
  collectTypes,
  collectState,
  serializeJsValue,
  serializeProp,
  buildStyleObject,
  isDynamic,
  extractDynamic,
};

export default { generateXeon };
