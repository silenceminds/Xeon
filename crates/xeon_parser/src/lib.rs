use xeon_ast::{
    AstNode, AttributeValue, ComponentNode, ImportNode, Prop, Statement, UiNode, XeonType,
};
use xeon_lexer::{Lexer, Token, TokenSpan};

#[derive(Debug, Clone)]
pub struct ParseError {
    pub message: String,
    pub line: usize,
    pub col: usize,
}

impl ParseError {
    /// Formats a Rust-style spatial diagnostic with file, line, column, source line, and caret.
    pub fn format_diagnostic(&self, file: &str, source: &str) -> String {
        let mut out = format!("error: {}\n  --> {}:{}:{}\n", self.message, file, self.line, self.col);
        if self.line > 0 {
            if let Some(src_line) = source.lines().nth(self.line - 1) {
                let line_num = self.line.to_string();
                let gutter_pad = " ".repeat(line_num.len());
                let caret_pad = " ".repeat(self.col.saturating_sub(1));
                out.push_str(&format!(" {} |\n", gutter_pad));
                out.push_str(&format!(" {} | {}\n", line_num, src_line));
                out.push_str(&format!(" {} | {}^\n", gutter_pad, caret_pad));
            }
        }
        out
    }
}

pub struct Parser<'a> {
    lexer: Lexer<'a>,
    current_token: TokenSpan,
}

impl<'a> Parser<'a> {
    pub fn new(mut lexer: Lexer<'a>) -> Self {
        let current_token = lexer.next_token();
        Self {
            lexer,
            current_token,
        }
    }

    fn advance(&mut self) {
        self.current_token = self.lexer.next_token();
    }

    fn error(&self, msg: &str) -> ParseError {
        ParseError {
            message: msg.to_string(),
            line: self.current_token.line,
            col: self.current_token.col,
        }
    }

    fn parse_attr_name(&mut self) -> Result<String, ParseError> {
        let mut name = if let Token::Identifier(ident) = &self.current_token.token {
            ident.clone()
        } else {
            return Err(self.error("Expected attribute name"));
        };
        self.advance();

        // Support hyphenated and namespaced attribute names: data-id, aria-label, stroke-width, xml:lang
        while self.current_token.token == Token::Minus || self.current_token.token == Token::Colon {
            let sep = if self.current_token.token == Token::Minus {
                '-'
            } else {
                ':'
            };
            self.advance();
            if let Token::Identifier(part) = &self.current_token.token {
                name.push(sep);
                name.push_str(part);
                self.advance();
            } else {
                return Err(self.error(&format!("Expected identifier after '{}' in attribute name", sep)));
            }
        }

        Ok(name)
    }

    fn finalize_ui_node(
        tag_name: String,
        attributes: Vec<(String, AttributeValue)>,
        children: Vec<UiNode>,
    ) -> UiNode {
        if tag_name == "If" {
            let mut condition = "false".to_string();
            for (k, v) in &attributes {
                if k == "condition" {
                    condition = match v {
                        AttributeValue::Expression(e) => e.clone(),
                        AttributeValue::String(s) => {
                            if s.starts_with('{') && s.ends_with('}') && s.len() >= 2 {
                                s[1..s.len() - 1].trim().to_string()
                            } else {
                                format!("\"{}\"", s)
                            }
                        }
                        AttributeValue::StyleObject(_) | AttributeValue::ResponsiveMap(_) => {
                            "false".to_string()
                        }
                    };
                }
            }
            return UiNode::If {
                condition,
                children,
            };
        }

        if tag_name == "For" {
            let mut item_name = "item".to_string();
            let mut collection = "[]".to_string();
            for (k, v) in &attributes {
                if k == "as" {
                    item_name = match v {
                        AttributeValue::String(s) => s.clone(),
                        AttributeValue::Expression(e) => e.clone(),
                        AttributeValue::StyleObject(_) | AttributeValue::ResponsiveMap(_) => {
                            "item".to_string()
                        }
                    };
                }
                if k == "each" {
                    collection = match v {
                        AttributeValue::Expression(e) => e.clone(),
                        AttributeValue::String(s) => {
                            if s.starts_with('{') && s.ends_with('}') && s.len() >= 2 {
                                s[1..s.len() - 1].trim().to_string()
                            } else {
                                s.clone()
                            }
                        }
                        AttributeValue::StyleObject(_) | AttributeValue::ResponsiveMap(_) => {
                            "[]".to_string()
                        }
                    };
                }
            }
            return UiNode::For {
                item_name,
                collection,
                children,
            };
        }

        if tag_name == "Variant" {
            let mut name = "default".to_string();
            for (k, v) in &attributes {
                if k == "name" {
                    if let AttributeValue::String(s) = v {
                        name = s.clone();
                    }
                }
            }
            return UiNode::Variant { name, children };
        }

        UiNode::Element {
            tag: tag_name,
            attributes,
            children,
        }
    }

    /// Parses children inside an element or fragment.
    /// Precondition: `current_token` is `>` (of the opening tag), and the lexer
    /// cursor sits immediately after `>`.
    /// Postcondition: `current_token` is `<` of the matching closing tag (or `Eof`).
    fn parse_ui_children(&mut self) -> Result<Vec<UiNode>, ParseError> {
        let mut children = Vec::new();
        loop {
            // Read raw plain text immediately following `>`, `/>`, `}`, or `</style>`.
            let raw_text = self.lexer.read_raw_text_until_delim();
            let normalized = normalize_ui_text(&raw_text);
            if !normalized.is_empty() {
                children.push(UiNode::Text(normalized));
            }

            self.advance(); // move to `<`, `{`, or Eof
            match self.current_token.token {
                Token::Eof => break,
                Token::AngleOpen => {
                    if self.lexer.peek_token().token == Token::Slash {
                        break;
                    }
                    // Leaves `current_token` at closing `>` (or `/>`'s `>`).
                    children.push(self.parse_ui_node_raw()?);
                }
                Token::OpenBrace => {
                    let raw = self.lexer.read_raw_brace_content();
                    let trimmed = raw.trim();
                    // Ignore JSX comments: {/* ... */}
                    if !(trimmed.starts_with("/*") && trimmed.ends_with("*/")) && !trimmed.is_empty()
                    {
                        children.push(UiNode::Expression(trimmed.to_string()));
                    }
                    // Lexer cursor is now immediately after `}`; next iteration reads text.
                }
                _ => break,
            }
        }
        Ok(children)
    }

    /// Parses a UI node and leaves `current_token` at the final `>` (of its closing
    /// tag or self-closing `/>`). For `<style>...</style>`, the lexer cursor sits
    /// immediately after `</style>`.
    fn parse_ui_node_raw(&mut self) -> Result<UiNode, ParseError> {
        if self.current_token.token != Token::AngleOpen {
            return Err(self.error("Expected '<' to start UI node"));
        }
        self.advance(); // Skip `<`

        // Fragment: <>...</>
        let is_fragment = self.current_token.token == Token::AngleClose;
        let tag_name = if is_fragment {
            String::new()
        } else if let Token::Identifier(name) = &self.current_token.token {
            let n = name.clone();
            self.advance();
            n
        } else {
            return Err(self.error("Expected Tag Name after '<'"));
        };

        // <style> blocks: capture raw CSS until the matching </style> closing tag.
        if tag_name == "style" {
            while self.current_token.token != Token::AngleClose
                && self.current_token.token != Token::Slash
                && self.current_token.token != Token::Eof
            {
                self.advance();
            }
            if self.current_token.token == Token::Slash {
                self.advance(); // `/`
                if self.current_token.token != Token::AngleClose {
                    return Err(self.error("Expected '>' after '/' in self-closing <style/>"));
                }
                return Ok(UiNode::StyleBlock {
                    rules: String::new(),
                });
            }
            let rules = self.lexer.read_raw_until_close_tag("style");
            // Cursor is now right after `</style>`.
            return Ok(UiNode::StyleBlock { rules });
        }

        let mut attributes = Vec::new();

        if !is_fragment {
            while self.current_token.token != Token::AngleClose
                && self.current_token.token != Token::Slash
                && self.current_token.token != Token::Eof
            {
                let attr_name = self.parse_attr_name()?;
                if self.current_token.token == Token::Assign {
                    self.advance();
                    if let Token::StringLiteral(attr_val) = self.current_token.token.clone() {
                        let value = if attr_val.len() >= 2
                            && attr_val.starts_with('{')
                            && attr_val.ends_with('}')
                        {
                            parse_attr_brace_value(&attr_name, &attr_val[1..attr_val.len() - 1])
                        } else {
                            AttributeValue::String(attr_val)
                        };
                        attributes.push((attr_name, value));
                        self.advance();
                    } else if self.current_token.token == Token::OpenBrace {
                        let raw = self.lexer.read_raw_brace_content();
                        let value = parse_attr_brace_value(&attr_name, &raw);
                        attributes.push((attr_name, value));
                        self.advance(); // resync current_token to token after '}'
                    } else {
                        return Err(self.error("Expected string literal or '{expr}' after '='"));
                    }
                } else {
                    // Boolean shorthand attribute: <button disabled> -> disabled: true
                    attributes.push((attr_name, AttributeValue::Expression("true".to_string())));
                }
            }

            if self.current_token.token == Token::Slash {
                self.advance(); // `/`
                if self.current_token.token != Token::AngleClose {
                    return Err(self.error("Expected '>' after '/' in self-closing tag"));
                }
                return Ok(Self::finalize_ui_node(tag_name, attributes, vec![]));
            }
        }

        if self.current_token.token != Token::AngleClose {
            return Err(self.error(&format!(
                "Expected '>' to close opening tag <{}>",
                if is_fragment { "" } else { &tag_name }
            )));
        }

        let children = self.parse_ui_children()?;

        // Validate Closing Tag matches Opening Tag
        if self.current_token.token != Token::AngleOpen {
            return Err(self.error(&format!(
                "Unclosed tag <{}>: expected </{}>",
                if is_fragment { "" } else { &tag_name },
                if is_fragment { "" } else { &tag_name }
            )));
        }
        self.advance(); // `<`
        if self.current_token.token != Token::Slash {
            return Err(self.error("Expected '/' in closing tag"));
        }
        self.advance(); // `/`

        if is_fragment {
            if self.current_token.token != Token::AngleClose {
                return Err(self.error("Expected '>' to close fragment '</>'"));
            }
            return Ok(UiNode::Element {
                tag: String::new(),
                attributes: vec![],
                children,
            });
        }

        if let Token::Identifier(closing_tag) = &self.current_token.token {
            if closing_tag != &tag_name {
                return Err(self.error(&format!(
                    "Mismatched closing tag. Expected </{}>, found </{}>",
                    tag_name, closing_tag
                )));
            }
        } else {
            return Err(self.error("Expected closing tag name"));
        }

        self.advance(); // skip name
        if self.current_token.token != Token::AngleClose {
            return Err(self.error(&format!("Expected '>' after </{}>", tag_name)));
        }

        Ok(Self::finalize_ui_node(tag_name, attributes, children))
    }

    fn parse_ui_node(&mut self) -> Result<UiNode, ParseError> {
        let node = self.parse_ui_node_raw()?;
        self.advance(); // consume trailing `>` (or resync after `</style>`)
        Ok(node)
    }

    fn parse_component_props(&mut self) -> Result<Vec<Prop>, ParseError> {
        let mut props = Vec::new();
        if self.current_token.token != Token::OpenParen {
            return Ok(props);
        }
        self.advance(); // `(`
        while self.current_token.token != Token::CloseParen && self.current_token.token != Token::Eof
        {
            if let Token::Identifier(prop_name) = &self.current_token.token {
                let name = prop_name.clone();
                self.advance();
                let prop_type = if self.current_token.token == Token::Colon {
                    self.advance();
                    let ty = match &self.current_token.token {
                        Token::Identifier(t) => match t.as_str() {
                            "string" | "String" => XeonType::String,
                            "number" | "Number" => XeonType::Number,
                            "boolean" | "Boolean" => XeonType::Boolean,
                            other => XeonType::Custom(other.to_string()),
                        },
                        _ => XeonType::Custom("any".to_string()),
                    };
                    self.advance();
                    ty
                } else {
                    XeonType::Custom("any".to_string())
                };
                props.push(Prop { name, prop_type });
                if self.current_token.token == Token::Comma {
                    self.advance();
                }
            } else {
                self.advance();
            }
        }
        if self.current_token.token == Token::CloseParen {
            self.advance();
        }
        Ok(props)
    }

    fn parse_state_declaration(&mut self) -> Result<Statement, ParseError> {
        self.advance(); // skip `let`
        if self.current_token.token != Token::OpenBracket {
            return Err(self.error("Expected '[' in state declaration `let [state, setState] = useState(...)`"));
        }
        self.advance(); // skip `[`
        let state_name = if let Token::Identifier(id) = &self.current_token.token {
            id.clone()
        } else {
            return Err(self.error("Expected state variable name"));
        };
        self.advance();
        if self.current_token.token == Token::Comma {
            self.advance();
        }
        let setter_name = if let Token::Identifier(id) = &self.current_token.token {
            id.clone()
        } else {
            return Err(self.error("Expected state setter name"));
        };
        self.advance();
        if self.current_token.token == Token::CloseBracket {
            self.advance();
        }
        if self.current_token.token == Token::Assign {
            self.advance();
        }

        // Advance to `(` of `useState(...)`
        while self.current_token.token != Token::OpenParen
            && self.current_token.token != Token::Semicolon
            && self.current_token.token != Token::Eof
        {
            self.advance();
        }

        let initial_value = if self.current_token.token == Token::OpenParen {
            let raw = self.lexer.read_raw_paren_content();
            let trimmed = raw.trim();
            self.advance(); // resync after `)`
            if trimmed.is_empty() {
                "null".to_string()
            } else {
                trimmed.to_string()
            }
        } else {
            "null".to_string()
        };

        while self.current_token.token != Token::Semicolon
            && self.current_token.token != Token::CloseBrace
            && self.current_token.token != Token::Eof
        {
            self.advance();
        }
        if self.current_token.token == Token::Semicolon {
            self.advance();
        }

        Ok(Statement::StateDeclaration {
            state_name,
            setter_name,
            initial_value,
        })
    }

    fn parse_component(&mut self, exported: bool) -> Result<ComponentNode, ParseError> {
        self.advance(); // skip `component`
        let comp_name = if let Token::Identifier(name) = &self.current_token.token {
            name.clone()
        } else {
            return Err(self.error("Expected component name after 'component'"));
        };
        self.advance();

        let props = self.parse_component_props()?;

        while self.current_token.token != Token::OpenBrace && self.current_token.token != Token::Eof
        {
            self.advance();
        }
        if self.current_token.token != Token::OpenBrace {
            return Err(self.error(&format!("Expected '{{' for component '{}'", comp_name)));
        }
        self.advance(); // skip `{`

        let mut body = Vec::new();
        let mut return_tree = UiNode::Element {
            tag: "div".to_string(),
            attributes: vec![],
            children: vec![],
        };

        while self.current_token.token != Token::CloseBrace
            && self.current_token.token != Token::Eof
        {
            match &self.current_token.token {
                Token::Let => {
                    // Distinguish `let [a, b] = useState(...)` from generic `let x = ...;`
                    if self.lexer.peek_token().token == Token::OpenBracket {
                        body.push(self.parse_state_declaration()?);
                    } else {
                        self.advance();
                    }
                }
                Token::Return => {
                    self.advance();
                    if self.current_token.token == Token::OpenParen {
                        self.advance();
                        return_tree = self.parse_ui_node()?;
                        if self.current_token.token == Token::CloseParen {
                            self.advance();
                        }
                    } else {
                        return_tree = self.parse_ui_node()?;
                    }
                    if self.current_token.token == Token::Semicolon {
                        self.advance();
                    }
                }
                _ => self.advance(),
            }
        }

        if self.current_token.token == Token::CloseBrace {
            self.advance();
        }

        Ok(ComponentNode {
            name: comp_name,
            exported,
            props,
            body,
            return_tree,
        })
    }

    pub fn parse_program(&mut self) -> Result<AstNode, ParseError> {
        let mut components = Vec::new();
        let mut imports = Vec::new();

        while self.current_token.token != Token::Eof {
            match self.current_token.token {
                Token::Import => {
                    self.advance(); // `import`
                    if self.current_token.token == Token::OpenBrace {
                        self.advance(); // `{`
                    }
                    let mut items = Vec::new();
                    while self.current_token.token != Token::CloseBrace
                        && self.current_token.token != Token::Eof
                    {
                        if let Token::Identifier(item) = &self.current_token.token {
                            items.push(item.clone());
                        }
                        self.advance();
                    }
                    if self.current_token.token == Token::CloseBrace {
                        self.advance();
                    }
                    if self.current_token.token == Token::From {
                        self.advance();
                    }
                    let module = if let Token::StringLiteral(mod_name) = &self.current_token.token {
                        mod_name.clone()
                    } else {
                        "".to_string()
                    };
                    if matches!(self.current_token.token, Token::StringLiteral(_)) {
                        self.advance();
                    }
                    if self.current_token.token == Token::Semicolon {
                        self.advance();
                    }
                    imports.push(ImportNode { items, module });
                }
                Token::Export => {
                    self.advance();
                    if self.current_token.token == Token::Component {
                        components.push(self.parse_component(true)?);
                    }
                }
                Token::Component => {
                    components.push(self.parse_component(false)?);
                }
                _ => self.advance(),
            }
        }
        Ok(AstNode::Program {
            imports,
            components,
        })
    }
}

/// Collapses excessive whitespace in raw element text while preserving single spaces
/// between words. Pure whitespace between tags becomes empty and is dropped.
fn normalize_ui_text(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return String::new();
    }
    trimmed.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// Splits a raw style/map string on `,` or `;` while respecting quotes and parentheses.
fn split_top_level_pairs(input: &str) -> Vec<&str> {
    let mut parts = Vec::new();
    let mut start = 0usize;
    let mut paren_depth: u32 = 0;
    let mut in_quote: Option<char> = None;
    let mut prev = '\0';

    for (idx, ch) in input.char_indices() {
        if let Some(q) = in_quote {
            if ch == q && prev != '\\' {
                in_quote = None;
            }
        } else {
            match ch {
                '\'' | '"' => in_quote = Some(ch),
                '(' => paren_depth += 1,
                ')' => paren_depth = paren_depth.saturating_sub(1),
                ',' | ';' if paren_depth == 0 => {
                    parts.push(&input[start..idx]);
                    start = idx + ch.len_utf8();
                }
                _ => {}
            }
        }
        prev = ch;
    }
    parts.push(&input[start..]);
    parts
}

/// Recognises three shapes inside `{...}` attribute values:
///   * `key: 'value', key: 'value'`  -> `StyleObject` (or `ResponsiveMap` when all
///     keys are breakpoint names `xs`/`sm`/`md`/`lg`/`xl`)
///   * anything else                 -> `Expression`
fn parse_attr_brace_value(attr_name: &str, raw: &str) -> AttributeValue {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return AttributeValue::Expression(String::new());
    }

    let segments = split_top_level_pairs(trimmed);
    let mut pairs: Vec<(String, String)> = Vec::new();
    let mut all_pairs = true;

    for seg in segments {
        let seg = seg.trim();
        if seg.is_empty() {
            continue;
        }
        let Some(colon_idx) = seg.find(':') else {
            all_pairs = false;
            continue;
        };
        let key = seg[..colon_idx].trim();
        let mut val = seg[colon_idx + 1..].trim();

        if key.is_empty()
            || !key
                .chars()
                .all(|c| c.is_alphanumeric() || c == '-' || c == '_')
        {
            all_pairs = false;
            continue;
        }

        // Guard against val.len() < 2 so a lone quote cannot panic.
        if val.len() >= 2
            && ((val.starts_with('\'') && val.ends_with('\''))
                || (val.starts_with('"') && val.ends_with('"')))
        {
            val = &val[1..val.len() - 1];
        }

        pairs.push((key.to_string(), val.to_string()));
    }

    if !all_pairs || pairs.is_empty() {
        return AttributeValue::Expression(trimmed.to_string());
    }

    let is_state_attr = matches!(attr_name, "hover" | "active" | "focus");
    if attr_name == "style" || is_state_attr {
        return AttributeValue::StyleObject(pairs);
    }

    let breakpoints = ["xs", "sm", "md", "lg", "xl"];
    if pairs.iter().all(|(k, _)| breakpoints.contains(&k.as_str())) {
        return AttributeValue::ResponsiveMap(pairs);
    }

    AttributeValue::StyleObject(pairs)
}

#[cfg(test)]
mod tests {
    use super::*;
    use xeon_ast::XeonGenerator;
    use xeon_codegen_js::VanillaJsGenerator;

    const PREMIUM_UI: &str = r#"
import { Button, Text, Container } from "@xeon/ui";

export component PremiumCard(title, count) {
    let [variant, setVariant] = useState("default");
    let [open, setOpen] = useState(false);

    return <Container layout="flex">
        {/* JSX comment ignored */}
        <style>
            .badge {
                padding: 4px 8px;
                border-radius: 4px;
            }
        </style>

        <Button
            class="btn"
            variant="primary"
            aria-label="Primary action"
            disabled
            style={ color: '#ffffff', background: 'rgba(0, 122, 204, 0.9)', padding: '12px' }
            hover={ background: '#005a9e' }
            padding={ sm: '8px', md: '16px', lg: '24px' }
        >
            Click me
        </Button>

        <Variant name="primary">
            <Text color="white">Primary variant active</Text>
        </Variant>

        <div class="meta">Count: {count + 1}</div>
        <Text class="badge">Premium UI</Text>
    </Container>;
}
"#;

    #[test]
    fn parses_premium_ui_features() {
        let lexer = xeon_lexer::Lexer::new(PREMIUM_UI);
        let mut parser = Parser::new(lexer);
        let ast = parser.parse_program().expect("premium-ui should parse");

        match ast {
            AstNode::Program { components, .. } => {
                assert_eq!(components.len(), 1);
                let comp = &components[0];
                assert_eq!(comp.name, "PremiumCard");
                assert!(comp.exported);
                assert_eq!(comp.props.len(), 2);
                assert_eq!(comp.body.len(), 2);
                assert!(has_style_block(&comp.return_tree));

                let button = find_element(&comp.return_tree, "Button").expect("Button element");
                let UiNode::Element {
                    attributes,
                    children,
                    ..
                } = button
                else {
                    unreachable!();
                };
                let attrs: std::collections::HashMap<_, _> =
                    attributes.iter().map(|(k, v)| (k.as_str(), v)).collect();

                assert_eq!(
                    attrs.get("aria-label"),
                    Some(&&AttributeValue::String("Primary action".to_string()))
                );
                assert_eq!(
                    attrs.get("disabled"),
                    Some(&&AttributeValue::Expression("true".to_string()))
                );

                match attrs.get("style") {
                    Some(AttributeValue::StyleObject(pairs)) => {
                        let map: std::collections::HashMap<_, _> =
                            pairs.iter().cloned().collect();
                        assert_eq!(map.get("color"), Some(&"#ffffff".to_string()));
                        assert_eq!(
                            map.get("background"),
                            Some(&"rgba(0, 122, 204, 0.9)".to_string())
                        );
                    }
                    other => panic!("expected style StyleObject, got {:?}", other),
                }

                assert!(matches!(children.first(), Some(UiNode::Text(t)) if t == "Click me"));

                assert!(has_variant(&comp.return_tree, "primary"));
            }
        }
    }

    #[test]
    fn generates_valid_vanilla_js() {
        let lexer = xeon_lexer::Lexer::new(PREMIUM_UI);
        let mut parser = Parser::new(lexer);
        let ast = parser.parse_program().expect("premium-ui should parse");
        let js = VanillaJsGenerator.generate(&ast).expect("codegen should succeed");

        // Runtime imports
        assert!(
            js.contains("import { h, useState, render, text, component } from '@xeon/runtime';"),
            "missing runtime imports:\n{}",
            js
        );
        // Exported + component() wrapped + props destructured
        assert!(
            js.contains("export const PremiumCard = component(function PremiumCard({ title, count } = {})"),
            "missing component wrapper:\n{}",
            js
        );
        // State declarations including boolean false
        assert!(
            js.contains("const [open, setOpen] = useState(false);"),
            "missing boolean useState:\n{}",
            js
        );
        // Capitalized tags emitted as identifiers, lowercase as strings
        assert!(js.contains("h(Container,"), "Container should be identifier:\n{}", js);
        assert!(js.contains("h(Button,"), "Button should be identifier:\n{}", js);
        assert!(js.contains("h(\"div\","), "div should be quoted string:\n{}", js);
        // Single-braced style object (no double braces)
        assert!(
            !js.contains("style: { {"),
            "style prop must not have double braces:\n{}",
            js
        );
        assert!(
            js.contains("\"aria-label\": \"Primary action\""),
            "hyphenated attribute key must be quoted:\n{}",
            js
        );
        // Text node and full expression preserved
        assert!(js.contains("\"Click me\""), "missing text node:\n{}", js);
        assert!(js.contains("text(count + 1)"), "missing expression:\n{}", js);
        // Auto-mount to #app
        assert!(js.contains("render(PremiumCard, root);"), "missing mount call:\n{}", js);
    }

    #[test]
    fn parses_if_for_and_fragments_without_stray_braces() {
        let src = r#"
component List() {
    let [show, setShow] = useState(true);
    return <>
        <If condition={show}>
            <span>One</span>
            <span>Two</span>
        </If>
        <For each={items} as="item">
            <li>{item.name}</li>
            <li>{item.price}</li>
        </For>
    </>;
}
"#;
        let mut parser = Parser::new(xeon_lexer::Lexer::new(src));
        let ast = parser.parse_program().expect("should parse fragment/if/for");
        let js = VanillaJsGenerator.generate(&ast).expect("should generate js");

        assert!(js.contains("h(null, null, ["), "missing fragment/array:\n{}", js);
        assert!(!js.contains("[{{"), "stray double brace in array:\n{}", js);
        assert!(js.contains("text(item.name)"), "missing item.name:\n{}", js);
        assert!(js.contains("(items).map((item) =>"), "missing map:\n{}", js);
    }

    #[test]
    fn parses_and_emits_quoted_brace_style_object() {
        let src = r#"
component App() {
    return <Container layout="flex" class="app" style="{ gap: '1rem', padding: '1rem' }" hover="{ background: '#111' }" onclick="{ () => setOpen(true) }">
        Hello
    </Container>;
}
"#;
        let mut parser = Parser::new(xeon_lexer::Lexer::new(src));
        let ast = parser.parse_program().expect("should parse quoted-brace style");
        let js = VanillaJsGenerator.generate(&ast).expect("should generate valid js");

        assert!(
            js.contains(r#"style: { "gap": "1rem", "padding": "1rem" }"#),
            "quoted-brace style should be emitted as a JS object literal:\n{}",
            js
        );
        assert!(
            js.contains(r##"hover: { "background": "#111" }"##),
            "quoted-brace hover should be emitted as a JS object literal:\n{}",
            js
        );
        assert!(
            js.contains("onclick: () => setOpen(true)"),
            "quoted-brace onclick should be emitted as a raw JS expression:\n{}",
            js
        );
    }

    #[test]
    fn composes_layout_children_and_props_with_css_functions() {
        let src = r#"
import { Hero } from "./components/hero.xeon";
import { Layout } from "./layout.xeon";

export component Layout(children, theme, palette) {
    return <div class="shell" data-theme="{theme}" style="{ background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.9), var(--surface-2))', backdropFilter: 'blur(12px)' }">
        {children}
    </div>;
}

export component App() {
    let [modalOpen, setModalOpen] = useState(false);
    return <Layout theme="dark" palette="{palette}">
        <Hero theme="dark" onOpenModal="{() => setModalOpen(true)}" />
        <footer>Xeon</footer>
    </Layout>;
}
"#;
        let mut parser = Parser::new(xeon_lexer::Lexer::new(src));
        let ast = parser.parse_program().expect("should parse multi-file composition");
        let js = VanillaJsGenerator.generate(&ast).expect("should generate valid js");

        // Relative imports skipped cleanly
        assert!(!js.contains("./components/hero.xeon"), "relative import should be skipped:\n{}", js);
        assert!(!js.contains("./layout.xeon"), "relative import should be skipped:\n{}", js);

        // Layout destructures children, theme, palette and forwards children directly (NOT text(children))
        assert!(
            js.contains("export const Layout = component(function Layout({ children, theme, palette } = {})"),
            "missing Layout destructured props:\n{}",
            js
        );
        assert!(
            js.contains("}, children)"),
            "children should be passed directly to h(), not wrapped in text():\n{}",
            js
        );
        assert!(
            !js.contains("text(children)"),
            "children must not be stringified with text():\n{}",
            js
        );

        // Complex CSS functions inside StyleObject preserved intact
        assert!(
            js.contains(r#""background": "linear-gradient(135deg, rgba(15, 23, 42, 0.9), var(--surface-2))""#),
            "linear-gradient / rgba / var() broken in style object:\n{}",
            js
        );
        assert!(
            js.contains(r#""backdropFilter": "blur(12px)""#),
            "backdropFilter missing in style object:\n{}",
            js
        );

        // Component call with props & children array
        assert!(
            js.contains("h(Layout, { theme: \"dark\", palette: palette }, ["),
            "Layout call should pass props and children array:\n{}",
            js
        );
        assert!(
            js.contains("h(Hero, { theme: \"dark\", onOpenModal: () => setModalOpen(true) }, null)"),
            "Hero call should pass props:\n{}",
            js
        );
    }

    #[test]
    fn parse_attr_single_quote_does_not_panic() {
        let val = parse_attr_brace_value("style", "content: '\"");
        assert!(matches!(val, AttributeValue::StyleObject(_)));
        let val2 = parse_attr_brace_value("style", "content: '");
        assert!(matches!(val2, AttributeValue::StyleObject(_)));
    }

    #[test]
    fn formats_spatial_diagnostic() {
        let src = "component Broken() {\n    return <div></span>;\n}";
        let mut parser = Parser::new(xeon_lexer::Lexer::new(src));
        let err = parser.parse_program().unwrap_err();
        let diag = err.format_diagnostic("app.xeon", src);
        assert!(diag.contains("app.xeon:2:"));
        assert!(diag.contains("Mismatched closing tag"));
        assert!(diag.contains("^"));
    }

    fn has_style_block(node: &UiNode) -> bool {
        match node {
            UiNode::StyleBlock { .. } => true,
            UiNode::Element { children, .. }
            | UiNode::If { children, .. }
            | UiNode::For { children, .. }
            | UiNode::Variant { children, .. } => children.iter().any(has_style_block),
            _ => false,
        }
    }

    fn has_variant(node: &UiNode, name: &str) -> bool {
        match node {
            UiNode::Variant { name: n, .. } if n == name => true,
            UiNode::Element { children, .. }
            | UiNode::If { children, .. }
            | UiNode::For { children, .. }
            | UiNode::Variant { children, .. } => children.iter().any(|c| has_variant(c, name)),
            _ => false,
        }
    }

    fn find_element<'a>(node: &'a UiNode, tag: &str) -> Option<&'a UiNode> {
        match node {
            UiNode::Element { tag: t, .. } if t == tag => Some(node),
            UiNode::Element { children, .. }
            | UiNode::If { children, .. }
            | UiNode::For { children, .. }
            | UiNode::Variant { children, .. } => {
                children.iter().find_map(|c| find_element(c, tag))
            }
            _ => None,
        }
    }
}
