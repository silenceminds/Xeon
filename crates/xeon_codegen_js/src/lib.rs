use xeon_ast::{AstNode, AttributeValue, ComponentNode, Statement, UiNode, XeonGenerator};

/// Generates plain vanilla JavaScript (no React, no TypeScript) that uses
/// the @xeon/runtime DOM API to build frontend UIs directly in the browser.
pub struct VanillaJsGenerator;

impl VanillaJsGenerator {
    fn quote(s: &str) -> String {
        let mut out = String::with_capacity(s.len() + 2);
        out.push('"');
        for ch in s.chars() {
            match ch {
                '\\' => out.push_str("\\\\"),
                '"' => out.push_str("\\\""),
                '\n' => out.push_str("\\n"),
                '\r' => out.push_str("\\r"),
                '\t' => out.push_str("\\t"),
                c => out.push(c),
            }
        }
        out.push('"');
        out
    }

    fn is_valid_js_identifier(key: &str) -> bool {
        let mut chars = key.chars();
        match chars.next() {
            Some(c) if c.is_ascii_alphabetic() || c == '_' || c == '$' => {
                chars.all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '$')
            }
            _ => false,
        }
    }

    fn format_prop_key(key: &str) -> String {
        if Self::is_valid_js_identifier(key) {
            key.to_string()
        } else {
            Self::quote(key)
        }
    }

    fn is_component_tag(tag: &str) -> bool {
        if tag.is_empty() || matches!(tag, "If" | "For" | "Variant") {
            return false;
        }
        tag.chars().next().is_some_and(|c| c.is_ascii_uppercase())
    }

    /// Convert an AttributeValue to a JavaScript expression.
    fn attr_value_to_js(val: &AttributeValue) -> String {
        match val {
            AttributeValue::String(s) => {
                if s.starts_with('{') && s.ends_with('}') && s.len() >= 2 {
                    s[1..s.len() - 1].trim().to_string()
                } else {
                    Self::quote(s)
                }
            }
            AttributeValue::Expression(e) => e.clone(),
            AttributeValue::StyleObject(pairs) | AttributeValue::ResponsiveMap(pairs) => {
                let entries: Vec<String> = pairs
                    .iter()
                    .map(|(k, v)| format!("{}: {}", Self::quote(k), Self::quote(v)))
                    .collect();
                format!("{{ {} }}", entries.join(", "))
            }
        }
    }

    fn gen_children_array(&self, child_js: &[String], depth: usize) -> String {
        let indent = "  ".repeat(depth);
        let child_indent = "  ".repeat(depth + 1);
        let items = child_js
            .iter()
            .map(|c| format!("{}{},", child_indent, c))
            .collect::<Vec<_>>()
            .join("\n");
        format!("[\n{}\n{}]", items, indent)
    }

    /// Generate JavaScript for a UiNode tree, returning a JS expression
    /// that evaluates to a DOM node / value created via @xeon/runtime.
    fn gen_node(&self, node: &UiNode, depth: usize) -> String {
        match node {
            UiNode::Text(s) => Self::quote(s),
            UiNode::Expression(expr) => {
                let trimmed = expr.trim();
                if trimmed == "children" || trimmed == "props.children" {
                    // Pass children straight through to h() so DOM nodes and arrays
                    // are appended directly instead of stringified by text().
                    trimmed.to_string()
                } else {
                    format!("text({})", expr)
                }
            }
            UiNode::If { condition, children } => {
                let child_js: Vec<String> = children
                    .iter()
                    .map(|c| self.gen_node(c, depth + 1))
                    .collect();
                let child_block = if child_js.is_empty() {
                    "document.createTextNode('')".to_string()
                } else if child_js.len() == 1 {
                    child_js[0].clone()
                } else {
                    format!("h(null, null, {})", self.gen_children_array(&child_js, depth))
                };
                format!("({}) ? ({}) : document.createTextNode('')", condition, child_block)
            }
            UiNode::For {
                item_name,
                collection,
                children,
            } => {
                let child_js: Vec<String> = children
                    .iter()
                    .map(|c| self.gen_node(c, depth + 1))
                    .collect();
                let child_block = if child_js.is_empty() {
                    "document.createTextNode('')".to_string()
                } else if child_js.len() == 1 {
                    child_js[0].clone()
                } else {
                    format!("h(null, null, {})", self.gen_children_array(&child_js, depth))
                };
                format!("({}).map(({}) => ({}))", collection, item_name, child_block)
            }
            UiNode::Element {
                tag,
                attributes,
                children,
            } => {
                let child_js: Vec<String> = children
                    .iter()
                    .map(|c| self.gen_node(c, depth + 1))
                    .collect();

                let children_arg = if child_js.is_empty() {
                    "null".to_string()
                } else if child_js.len() == 1 {
                    child_js[0].clone()
                } else {
                    self.gen_children_array(&child_js, depth)
                };

                // Fragment: <>...</>
                if tag.is_empty() {
                    return format!("h(null, null, {})", children_arg);
                }

                let mut props: Vec<String> = Vec::new();
                for (key, val) in attributes {
                    let js_val = Self::attr_value_to_js(val);
                    let prop_key = if key == "class" || key == "className" {
                        "className".to_string()
                    } else {
                        Self::format_prop_key(key)
                    };
                    props.push(format!("{}: {}", prop_key, js_val));
                }

                let props_str = if props.is_empty() {
                    "null".to_string()
                } else {
                    format!("{{ {} }}", props.join(", "))
                };

                let tag_expr = if Self::is_component_tag(tag) {
                    tag.clone()
                } else {
                    Self::quote(tag)
                };

                format!("h({}, {}, {})", tag_expr, props_str, children_arg)
            }
            UiNode::StyleBlock { rules } => {
                format!(
                    "(function() {{ var s = document.createElement('style'); s.textContent = {}; document.head.appendChild(s); return document.createTextNode(''); }})()",
                    Self::quote(rules)
                )
            }
            UiNode::Variant { name: _, children } => {
                let child_js: Vec<String> = children
                    .iter()
                    .map(|c| self.gen_node(c, depth + 1))
                    .collect();
                if child_js.is_empty() {
                    "document.createTextNode('')".to_string()
                } else if child_js.len() == 1 {
                    child_js[0].clone()
                } else {
                    format!("h(null, null, {})", self.gen_children_array(&child_js, depth))
                }
            }
        }
    }

    fn gen_component_params(comp: &ComponentNode) -> String {
        if comp.props.is_empty() {
            "props = {}".to_string()
        } else if comp.props.len() == 1 && comp.props[0].name == "props" {
            "props = {}".to_string()
        } else {
            let names: Vec<&str> = comp.props.iter().map(|p| p.name.as_str()).collect();
            format!("{{ {} }} = {{}}", names.join(", "))
        }
    }

    fn gen_component_body(&self, comp: &ComponentNode) -> String {
        let mut state_lines: Vec<String> = Vec::new();
        for stmt in &comp.body {
            match stmt {
                Statement::StateDeclaration {
                    state_name,
                    setter_name,
                    initial_value,
                } => {
                    state_lines.push(format!(
                        "  const [{}, {}] = useState({});",
                        state_name, setter_name, initial_value
                    ));
                }
                Statement::Expression(expr) => {
                    state_lines.push(format!("  {}", expr));
                }
            }
        }

        let ui_code = self.gen_node(&comp.return_tree, 1);
        let export_prefix = if comp.exported { "export " } else { "" };
        let params = Self::gen_component_params(comp);

        let body_block = if state_lines.is_empty() {
            String::new()
        } else {
            format!("{}\n\n", state_lines.join("\n"))
        };

        format!(
            "{}const {} = component(function {}({}) {{\n{}  return {};\n}});",
            export_prefix, comp.name, comp.name, params, body_block, ui_code
        )
    }
}

impl XeonGenerator for VanillaJsGenerator {
    fn generate(&self, ast: &AstNode) -> Result<String, String> {
        match ast {
            AstNode::Program {
                imports,
                components,
            } => {
                let mut output = String::from(
                    "import { h, useState, render, text, component } from '@xeon/runtime';\n",
                );
                for imp in imports {
                    // Skip relative .xeon module imports; multi-file bundling resolves them.
                    if imp.module.starts_with("./") || imp.module.starts_with("../") {
                        continue;
                    }
                    output.push_str(&format!(
                        "import {{ {} }} from \"{}\";\n",
                        imp.items.join(", "),
                        imp.module
                    ));
                }
                output.push('\n');

                for comp in components {
                    output.push_str(&self.gen_component_body(comp));
                    output.push_str("\n\n");
                }

                // Mount the first component to #app
                if let Some(first) = components.first() {
                    output.push_str(&format!(
                        "document.addEventListener('DOMContentLoaded', function() {{\n  const root = document.getElementById('app');\n  if (root) {{\n    render({}, root);\n  }}\n}});\n",
                        first.name
                    ));
                }

                Ok(output)
            }
        }
    }
}
