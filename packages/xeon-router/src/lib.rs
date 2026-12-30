use xeon_ast::{ComponentNode, UiNode};

// ---------------------------------------------------------------------------
// Router configuration
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum RouterMode {
    #[default]
    Hash,
    History,
}

impl RouterMode {
    pub fn from_str(s: &str) -> Self {
        match s {
            "history" => RouterMode::History,
            _ => RouterMode::Hash,
        }
    }

    pub fn as_str(&self) -> &str {
        match self {
            RouterMode::Hash => "hash",
            RouterMode::History => "history",
        }
    }
}

#[derive(Debug, Clone)]
pub struct RouteDef {
    pub path: String,
    pub component: String,
}

// ---------------------------------------------------------------------------
// Route collection from a parsed Xeon AST
// ---------------------------------------------------------------------------

/// Collect every `<Route path="/" component={App} />` declared in the program.
pub fn collect_routes(components: &[ComponentNode]) -> Vec<RouteDef> {
    let mut routes = Vec::new();
    for comp in components {
        collect_routes_from_tree(&comp.return_tree, &mut routes);
    }
    routes
}

fn collect_routes_from_tree(node: &UiNode, routes: &mut Vec<RouteDef>) {
    match node {
        UiNode::Element { tag, attributes, children } => {
            if tag == "Route" {
                if let Some(path) = attr_string(attributes, "path") {
                    let component = attr_expression(attributes, "component").unwrap_or_else(|| "App".to_string());
                    routes.push(RouteDef { path, component });
                }
            }
            for child in children {
                collect_routes_from_tree(child, routes);
            }
        }
        UiNode::If { children, .. } => {
            for child in children {
                collect_routes_from_tree(child, routes);
            }
        }
        UiNode::For { children, .. } => {
            for child in children {
                collect_routes_from_tree(child, routes);
            }
        }
        UiNode::Variant { children, .. } => {
            for child in children {
                collect_routes_from_tree(child, routes);
            }
        }
        UiNode::StyleBlock { .. } | UiNode::Expression(_) | UiNode::Text(_) => {}
    }
}

fn attr_string(attributes: &[(String, xeon_ast::AttributeValue)], key: &str) -> Option<String> {
    attributes
        .iter()
        .find(|(k, _)| k == key)
        .and_then(|(_, v)| match v {
            xeon_ast::AttributeValue::String(s) => Some(s.clone()),
            xeon_ast::AttributeValue::Expression(e) => Some(e.clone()),
            // StyleObject and ResponsiveMap are not valid route paths.
            _ => None,
        })
}

fn attr_expression(attributes: &[(String, xeon_ast::AttributeValue)], key: &str) -> Option<String> {
    attributes
        .iter()
        .find(|(k, _)| k == key)
        .and_then(|(_, v)| match v {
            xeon_ast::AttributeValue::Expression(e) => Some(e.clone()),
            _ => None,
        })
}

/// Collect every element tag used in the program (for tree-shaking `@xeon/ui` imports).
pub fn collect_used_tags(components: &[ComponentNode]) -> Vec<String> {
    let mut tags = Vec::new();
    for comp in components {
        collect_tags_from_tree(&comp.return_tree, &mut tags);
    }
    tags.sort();
    tags.dedup();
    tags
}

fn collect_tags_from_tree(node: &UiNode, tags: &mut Vec<String>) {
    match node {
        UiNode::Element { tag, children, .. } => {
            tags.push(tag.clone());
            for child in children {
                collect_tags_from_tree(child, tags);
            }
        }
        UiNode::If { children, .. } => {
            for child in children {
                collect_tags_from_tree(child, tags);
            }
        }
        UiNode::For { children, .. } => {
            for child in children {
                collect_tags_from_tree(child, tags);
            }
        }
        UiNode::Variant { children, .. } => {
            for child in children {
                collect_tags_from_tree(child, tags);
            }
        }
        UiNode::StyleBlock { .. } | UiNode::Expression(_) | UiNode::Text(_) => {}
    }
}

// ---------------------------------------------------------------------------
// Browser router runtime source (embedded JS)
// ---------------------------------------------------------------------------

/// The client-side router runtime source code, written to `dist/xeon-router.js`.
pub fn runtime_js() -> &'static str {
    include_str!("xeon-router.js")
}

/// Escape a Rust string for safe inclusion inside a double-quoted JS string literal.
fn escape_js_string(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for ch in s.chars() {
        match ch {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            '<' => out.push_str("\\u003c"),
            '>' => out.push_str("\\u003e"),
            c => out.push(c),
        }
    }
    out
}

/// Generate the router bootstrap snippet that registers all collected routes.
pub fn generate_bootstrap(routes: &[RouteDef], mode: RouterMode, mount_id: &str) -> String {
    let escaped_mount = escape_js_string(mount_id);
    let mut out = String::new();
    out.push_str("\nimport { createRouter, Link, Route, useRoute } from \"./xeon-router.js\";\n");
    out.push_str(&format!(
        "var __xeonRouter = createRouter({{ mode: \"{}\", mountId: \"{}\" }});\n",
        mode.as_str(),
        escaped_mount
    ));
    for route in routes {
        out.push_str(&format!(
            "__xeonRouter.register(\"{}\", {});\n",
            escape_js_string(&route.path),
            route.component
        ));
    }
    out.push_str(&format!("__xeonRouter.mount(\"{}\");\n", escaped_mount));
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use xeon_ast::AttributeValue;

    fn make_component(name: &str, return_tree: UiNode) -> ComponentNode {
        ComponentNode {
            name: name.to_string(),
            exported: false,
            props: vec![],
            body: vec![],
            return_tree,
        }
    }

    #[test]
    fn mode_from_str() {
        assert_eq!(RouterMode::from_str("history"), RouterMode::History);
        assert_eq!(RouterMode::from_str("hash"), RouterMode::Hash);
        assert_eq!(RouterMode::from_str("whatever"), RouterMode::Hash);
    }

    #[test]
    fn collect_routes_finds_nested_routes() {
        let comp = make_component(
            "App",
            UiNode::Element {
                tag: "Box".to_string(),
                attributes: vec![],
                children: vec![
                    UiNode::Element {
                        tag: "Route".to_string(),
                        attributes: vec![
                            ("path".to_string(), AttributeValue::String("/".to_string())),
                            ("component".to_string(), AttributeValue::Expression("Home".to_string())),
                        ],
                        children: vec![],
                    },
                    UiNode::If {
                        condition: "loggedIn".to_string(),
                        children: vec![UiNode::Element {
                            tag: "Route".to_string(),
                            attributes: vec![
                                ("path".to_string(), AttributeValue::String("/dashboard".to_string())),
                                ("component".to_string(), AttributeValue::Expression("Dashboard".to_string())),
                            ],
                            children: vec![],
                        }],
                    },
                ],
            },
        );
        let routes = collect_routes(&[comp]);
        assert_eq!(routes.len(), 2);
        assert_eq!(routes[0].path, "/");
        assert_eq!(routes[0].component, "Home");
        assert_eq!(routes[1].path, "/dashboard");
        assert_eq!(routes[1].component, "Dashboard");
    }

    #[test]
    fn collect_used_tags_deduplicates_and_sorts() {
        let comp = make_component(
            "App",
            UiNode::Element {
                tag: "VStack".to_string(),
                attributes: vec![],
                children: vec![
                    UiNode::Element {
                        tag: "Button".to_string(),
                        attributes: vec![],
                        children: vec![],
                    },
                    UiNode::Element {
                        tag: "Button".to_string(),
                        attributes: vec![],
                        children: vec![],
                    },
                    UiNode::For {
                        item_name: "x".to_string(),
                        collection: "items".to_string(),
                        children: vec![UiNode::Element {
                            tag: "Card".to_string(),
                            attributes: vec![],
                            children: vec![],
                        }],
                    },
                ],
            },
        );
        let tags = collect_used_tags(&[comp]);
        assert_eq!(tags, vec!["Button", "Card", "VStack"]);
    }

    #[test]
    fn generate_bootstrap_escapes_strings() {
        let routes = vec![RouteDef {
            path: "/a\"b\\c".to_string(),
            component: "Page".to_string(),
        }];
        let js = generate_bootstrap(&routes, RouterMode::History, "root\"el");
        assert!(js.contains("mode: \"history\""));
        assert!(js.contains("mountId: \"root\\\"el\""));
        assert!(js.contains("__xeonRouter.register(\"/a\\\"b\\\\c\", Page);"));
        assert!(js.contains("__xeonRouter.mount(\"root\\\"el\");"));
    }
}
