use std::fs;

/// Application scaffolding templates.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Template {
    Minimal,
    Dashboard,
    Landing,
}

impl Template {
    pub fn from_name(name: &str) -> Option<Self> {
        match name {
            "minimal" => Some(Template::Minimal),
            "dashboard" => Some(Template::Dashboard),
            "landing" => Some(Template::Landing),
            _ => None,
        }
    }

    pub fn variants() -> &'static [&'static str] {
        &["minimal", "dashboard", "landing"]
    }

    pub fn name(&self) -> &'static str {
        match self {
            Template::Minimal => "minimal",
            Template::Dashboard => "dashboard",
            Template::Landing => "landing",
        }
    }

    /// The `src/App.xeon` content for this template (uses canonical Xeon syntax).
    fn app_xeon(&self) -> &'static str {
        match self {
            Template::Minimal => r#"import { Container, Text, Button, Card, Badge } from "@xeon/ui";

component App() {
    let [count, setCount] = useState(0);
    let [theme, setTheme] = useState("dark");

    return <Container layout="flex" class="app">
        <Text size="2xl" weight="bold" color="primary">Xeon</Text>
        <Badge variant="secondary">{theme}</Badge>
        <Button variant="ghost" action="{() => setTheme(theme === 'dark' ? 'light' : 'dark')}">
            Toggle Theme
        </Button>
        <Card variant="elevated" padding="lg">
            <Text size="xl" color="muted">Count</Text>
            <Text size="4xl" weight="bold" color="accent">{count}</Text>
            <Button variant="primary" action="{() => setCount(count + 1)}">
                Increment
            </Button>
        </Card>
    </Container>;
}
"#,
            Template::Dashboard => r#"import { Container, Sidebar, Text, Button, Card } from "@xeon/ui";

component App() {
    let [active, setActive] = useState("dashboard");

    return <Container layout="flex" class="app">
        <Sidebar width="240px">
            <Button variant="ghost" action="{() => setActive('dashboard')}">Dashboard</Button>
            <Button variant="ghost" action="{() => setActive('analytics')}">Analytics</Button>
            <Button variant="ghost" action="{() => setActive('settings')}">Settings</Button>
        </Sidebar>

        <Container layout="flex" padding="24px">
            <Card variant="elevated" padding="lg">
                <Text size="xl" weight="bold">Dashboard</Text>
                <Text color="muted">Active view: {active}</Text>
            </Card>
        </Container>
    </Container>;
}
"#,
            Template::Landing => r#"import { Container, Heading, Text, Button } from "@xeon/ui";

component App() {
    let [started, setStarted] = useState(false);

    return <Container layout="flex" class="app">
        <Heading level="h1" size="4xl" weight="bold">Welcome to Xeon</Heading>
        <Text size="lg" color="muted">Build browser-first UIs with zero Node.js tooling.</Text>
        <Button variant="primary" action="{() => setStarted(true)}">Get Started</Button>
        <If condition="{started}">
            <Text color="accent">Workspace ready!</Text>
        </If>
    </Container>;
}
"#,
        }
    }
}

/// Write the base `xeon.toml` (aligned with the workspace root config).
fn xeon_toml() -> &'static str {
    r#"[package]
name = "xeon-app"
version = "0.1.0"
target = "js"

[dependencies]
"@xeon/ui" = "latest"
"@xeon/runtime" = "latest"

[dev]
port = 3000
hmr = true

[build]
minify = false
sourcemaps = true
"#
}

pub fn init_project(template: Option<&str>) -> Result<(), String> {
    println!("📦 Initializing new Xeon workspace...");
    fs::create_dir_all("src").map_err(|e| format!("Failed to create src/: {}", e))?;

    let tmpl = match template {
        Some(name) => match Template::from_name(name) {
            Some(t) => {
                println!("🎨 Using template: {}", name);
                t
            }
            None => {
                eprintln!(
                    "⚠️  Unknown template '{}'. Available: {:?}. Falling back to 'minimal'.",
                    name,
                    Template::variants()
                );
                Template::Minimal
            }
        },
        None => Template::Minimal,
    };

    fs::write("xeon.toml", xeon_toml())
        .map_err(|e| format!("Failed to write xeon.toml: {}", e))?;
    fs::write("src/App.xeon", tmpl.app_xeon())
        .map_err(|e| format!("Failed to write src/App.xeon: {}", e))?;

    println!("🎉 Workspace created with the '{}' template!", tmpl.name());
    println!("   Run `xeonc build` or `xeonc dev`.");
    Ok(())
}
