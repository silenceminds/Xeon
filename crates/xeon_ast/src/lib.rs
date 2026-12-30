#[derive(Debug, Clone, PartialEq)]
pub enum XeonType { String, Number, Boolean, Custom(String) }

#[derive(Debug, Clone)]
pub struct Prop {
    pub name: String,
    pub prop_type: XeonType,
}

#[derive(Debug, Clone)]
pub enum Statement {
    StateDeclaration {
        state_name: String,
        setter_name: String,
        initial_value: String,
    },
    Expression(String), 
}

#[derive(Debug, Clone)]
pub struct ImportNode {
    pub items: Vec<String>,
    pub module: String,
}

#[derive(Debug, Clone, PartialEq)]
pub enum AttributeValue {
    String(String),
    Expression(String),
    // Inline style object: style="{ color: 'red', padding: '16px' }"
    StyleObject(Vec<(String, String)>),
    // Responsive breakpoint map: padding="{ sm: '8px', md: '16px' }"
    ResponsiveMap(Vec<(String, String)>),
}

#[derive(Debug, Clone)]
pub enum AstNode {
    Program { imports: Vec<ImportNode>, components: Vec<ComponentNode> },
}

#[derive(Debug, Clone)]
pub struct ComponentNode {
    pub name: String,
    pub exported: bool,
    pub props: Vec<Prop>,
    pub body: Vec<Statement>,
    pub return_tree: UiNode,
}

#[derive(Debug, Clone)]
pub enum UiNode {
    Element {
        tag: String,
        attributes: Vec<(String, AttributeValue)>,
        children: Vec<UiNode>,
    },
    Text(String),
    Expression(String),
    If {
        condition: String,
        children: Vec<UiNode>,
    },
    For {
        item_name: String,
        collection: String,
        children: Vec<UiNode>,
    },
    // Inline <style> block inside a component
    StyleBlock { rules: String },
    // Variant-based styling block: <Variant name="primary"> ... </Variant>
    Variant { name: String, children: Vec<UiNode> },
}

pub trait XeonGenerator {
    fn generate(&self, ast: &AstNode) -> Result<String, String>;
}