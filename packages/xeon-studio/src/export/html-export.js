/**
 * @xeon/studio — HTML export (ES module)
 *
 * Converts a visual component tree into a complete HTML file
 * that imports @xeon/runtime and @xeon/ui and mounts the generated component.
 */

import {
  generateXeon,
  collectTypes,
  collectState,
  serializeJsValue,
  isDynamic,
  extractDynamic,
} from './xeon-generator.js';

const DEFAULT_OPTIONS = {
  componentName: "App",
  title: "Xeon App",
  indent: 4,
  includeId: false,
};

// Runtime helpers imported into the generated HTML page.
const RUNTIME_IMPORTS = "render, h, useState, component, text";

function indentSize(options) {
  return Math.max(0, Number(options.indent) || 4);
}

function ind(depth, size) {
  return " ".repeat(depth * size);
}

function escapeHtml(text) {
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
 * Serialize a single prop value to JavaScript (for the runtime component).
 * Dynamic "{expr}" expressions are emitted as raw JS; static strings are
 * quoted; handlers/arrow functions are emitted as-is.
 */
function serializePropJS(key, value) {
  if (value === undefined || value === null) return "undefined";
  if (isDynamic(value)) return extractDynamic(value);
  if (typeof value === "function") return value.toString();
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  if (typeof value === "object") return serializeJsValue(value);
  return "'" + escapeJsString(String(value)) + "'";
}

function buildStyleProp(node) {
  const props = node.props || {};
  const style = {};
  let dynamic = null;

  if (props.style !== undefined && props.style !== null) {
    if (isDynamic(props.style)) {
      dynamic = extractDynamic(props.style);
    } else if (typeof props.style === "string") {
      style.cssText = props.style;
    } else if (typeof props.style === "object" && !Array.isArray(props.style)) {
      Object.assign(style, props.style);
    }
  }

  for (const [src, css] of Object.entries({
    x: "left", y: "top", width: "width", height: "height",
    left: "left", top: "top", right: "right", bottom: "bottom",
  })) {
    if (props[src] !== undefined && props[src] !== null) {
      style[css] = props[src];
    }
  }

  if (dynamic) return "style: {" + dynamic + "}";
  if (Object.keys(style).length === 0) return null;
  const parts = Object.entries(style).map(([k, v]) => {
    const camel = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    return camel + ": " + serializeJsValue(v);
  });
  return "style: {" + parts.join(", ") + "}";
}

// ──────────────────────────── JS runtime translator ────────────────────────────

/**
 * Translate one tree node into a JS expression that, when evaluated, returns
 * a DOM node (or fragment) using @xeon/ui component functions and `h`.
 *
 * Component nodes are called directly: Container({ props, children: [...] })
 * because @xeon/ui components read `props.children` and build DOM via h().
 * Dynamic text children are wrapped in `text(...)` so state getters resolve.
 */
function generateRuntimeNode(node, depth, ctx) {
  const size = ctx.options.indent;

  if (!node) return "null";

  // Plain text leaf.
  if (node.type === "text") {
    return "'" + escapeJsString(String(node.text !== undefined ? node.text : "")) + "'";
  }

  // ─── Conditional marker: condition ? fragment : null ───
  if (node.type === "If" || node.condition) {
    const condition = (node.props && node.props.condition !== undefined)
      ? node.props.condition : node.condition;
    const condExpr = extractDynamic(condition) || condition || "true";
    const children = collectRuntimeChildren(node, depth + 1, ctx);
    const childArgs = children.length ? ", " + children.join(", ") : "";
    return "(" + condExpr + ") ? h(null, null" + childArgs + ") : null";
  }

  // ─── Loop marker: items.map(item => fragment) ───
  if (node.type === "For" || node.for) {
    const forDecl = node.for || {};
    const props = node.props || {};
    const items = props.items !== undefined ? props.items : forDecl.items;
    const item = props.item !== undefined ? props.item : (forDecl.item || "item");
    const itemsExpr = extractDynamic(items) || items || "[]";
    const children = collectRuntimeChildren(node, depth + 1, ctx);
    const childArgs = children.length ? ", " + children.join(", ") : "";
    return "(" + itemsExpr + ").map((" + item + ") => h(null, null" + childArgs + "))";
  }

  // ─── Regular component element ───
  const tag = node.type || "div";
  const props = node.props || {};
  const entries = [];

  const styleProp = buildStyleProp(node);
  if (styleProp) entries.push(styleProp);

  const propKeys = Object.keys(props);
  for (const key of propKeys) {
    if (key === "style") continue;
    if (key === "children") continue;
    if (key === "text") continue;
    const val = serializePropJS(key, props[key]);
    entries.push(key + ": " + val);
  }

  const children = collectRuntimeChildren(node, depth + 1, ctx);
  if (children.length) entries.push("children: [" + children.join(", ") + "]");

  if (ctx.options.includeId && node.id) {
    entries.push("id: '" + escapeJsString(String(node.id)) + "'");
  }

  return tag + "({" + entries.join(", ") + "})";
}

function collectRuntimeChildren(node, depth, ctx) {
  const out = [];

  const textContent = node.text !== undefined && node.text !== null
    ? node.text
    : (node.props && node.props.text !== undefined && node.props.text !== null
      ? node.props.text
      : undefined);

  if (textContent !== undefined) {
    out.push(serializeTextChild(textContent));
  }

  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      if (!child) continue;
      if (child.type === "fragment") {
        if (child.text !== undefined && child.text !== null) {
          out.push(serializeTextChild(child.text));
        }
        if (Array.isArray(child.children)) {
          for (const gc of child.children) out.push(generateRuntimeNode(gc, depth, ctx));
        }
      } else if (child.type === "text") {
        out.push(serializeTextChild(child.text !== undefined ? child.text : ""));
      } else {
        out.push(generateRuntimeNode(child, depth, ctx));
      }
    }
  }

  return out;
}

function serializeTextChild(value) {
  const s = String(value);
  if (isDynamic(s)) {
    // Dynamic expression → resolve the state getter via text().
    return "text(" + extractDynamic(s) + ")";
  }
  // Static text → plain string (runtime turns it into a text node).
  return "'" + escapeJsString(s) + "'";
}

function serializeUseState(decl) {
  const init = decl.initial === undefined ? "undefined" : serializeJsValue(decl.initial);
  return "const [" + decl.name + ", " + decl.setName + "] = useState(" + init + ");";
}

// ──────────────────────────── public API ────────────────────────────

/**
 * Export a component tree as a complete HTML string.
 *
 * @param {Object|Array} componentTree - root node (or array of root nodes)
 * @param {Object} [options]
 * @param {string} [options.componentName="App"]
 * @param {string} [options.title="Xeon App"]
 * @param {number} [options.indent=4]
 * @param {boolean} [options.includeId=false]
 * @returns {string} complete HTML document
 */
function exportHTML(componentTree, options) {
  const opts = Object.assign({}, DEFAULT_OPTIONS, options);
  const size = indentSize(opts);
  const ctx = {
    options: {
      componentName: opts.componentName,
      indent: size,
      includeId: !!opts.includeId,
    },
  };

  const types = new Set();
  const stateMap = new Map();
  const roots = Array.isArray(componentTree) ? componentTree : [componentTree];
  for (const root of roots) {
    collectTypes(root, types);
    collectState(root, stateMap);
  }

  const componentTypes = [...types].sort();
  const stateDecls = [...stateMap.values()];

  // --- Generated .xeon source (embedded as a reference) ---
  const xeonSource = generateXeon(componentTree, {
    componentName: opts.componentName,
    indent: size,
    includeId: !!opts.includeId,
  });

  // --- Executable vanilla-JS component using @xeon/runtime ---
  let js = "";

  // useState declarations.
  if (stateDecls.length > 0) {
    for (const decl of stateDecls) {
      js += ind(1, size) + serializeUseState(decl) + "\n";
    }
    js += "\n";
  }

  const validRoots = roots.filter(Boolean);
  let body;
  if (validRoots.length === 0) {
    body = "h('div', null)";
  } else if (validRoots.length === 1) {
    body = generateRuntimeNode(validRoots[0], 1, ctx);
  } else {
    body = "h(null, null, " + validRoots.map((root) => generateRuntimeNode(root, 1, ctx)).join(", ") + ")";
  }
  js += ind(1, size) + "return " + body + ";\n";

  const componentJS =
    "const " + opts.componentName + " = component(() => {\n" +
    js +
    "});\n\n" +
    "render(" + opts.componentName + ", document.getElementById(\"root\"));";

  // --- HTML document ---
  let html = "";
  html += "<!DOCTYPE html>\n";
  html += "<html lang=\"en\">\n";
  html += "<head>\n";
  html += "  <meta charset=\"UTF-8\">\n";
  html += "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n";
  html += "  <title>" + escapeHtml(opts.title) + "</title>\n";
  html += "  <style>\n";
  html += "    body { margin: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }\n";
  html += "    #root { padding: 1.5rem; }\n";
  html += "  </style>\n";
  html += "</head>\n";
  html += "<body>\n";
  html += '  <div id="root"></div>\n';
  html += "\n";
  html += '  <link rel="stylesheet" href="../xeon-ui/src/styles/globals.css">\n';
  html += '  <script type="importmap">\n';
  html += "    {\n";
  html += '      "imports": {\n';
  html += '        "@xeon/runtime": "../xeon-runtime/src/xeon-runtime.js",\n';
  html += '        "@xeon/ui": "../xeon-ui/src/xeon-ui.js"\n';
  html += "      }\n";
  html += "    }\n";
  html += "  </script>\n";
  html += "\n";
  html += '  <script type="module">\n';
  html += "    import { " + RUNTIME_IMPORTS + " } from \"@xeon/runtime\";\n";
  if (componentTypes.length > 0) {
    html += "    import { " + componentTypes.join(", ") + " } from \"@xeon/ui\";\n";
  }
  html += "\n";
  html += "    // ── Generated .xeon source (reference) ──\n";
  html += "    /*\n" + xeonSource.trimEnd() + "\n    */\n";
  html += "\n";
  html += "    // ── Executable component ──\n";
  html += componentJS.replace(/^/gm, "    ");
  html += "\n";
  html += "  </script>\n";
  html += "</body>\n";
  html += "</html>\n";

  return html;
}

export { exportHTML, generateRuntimeNode };
export default { exportHTML, generateRuntimeNode };
