use std::collections::HashMap;
use std::fs;

/// The `xeon.toml` workspace configuration (parsed with zero external dependencies).
#[derive(Debug, Clone)]
pub struct Config {
    pub package: Package,
    pub dependencies: HashMap<String, String>,
    pub dev: DevConfig,
    pub build: BuildConfig,
    pub router: RouterConfig,
}

#[derive(Debug, Clone)]
pub struct Package {
    pub name: String,
    pub version: String,
    pub target: String,
}

#[derive(Debug, Clone)]
pub struct DevConfig {
    pub port: u16,
    pub hmr: bool,
}

#[derive(Debug, Clone)]
pub struct BuildConfig {
    pub minify: bool,
    pub sourcemaps: bool,
}

#[derive(Debug, Clone)]
pub struct RouterConfig {
    pub enabled: bool,
    pub mode: String,
}

impl Default for Config {
    fn default() -> Self {
        Config {
            package: Package {
                name: "xeon-app".to_string(),
                version: "0.1.0".to_string(),
                target: "js".to_string(),
            },
            dependencies: HashMap::new(),
            dev: DevConfig::default(),
            build: BuildConfig::default(),
            router: RouterConfig::default(),
        }
    }
}

impl Default for DevConfig {
    fn default() -> Self {
        DevConfig {
            port: 3000,
            hmr: true,
        }
    }
}

impl Default for BuildConfig {
    fn default() -> Self {
        BuildConfig {
            minify: false,
            sourcemaps: true,
        }
    }
}

impl Default for RouterConfig {
    fn default() -> Self {
        RouterConfig {
            enabled: false,
            mode: "hash".to_string(),
        }
    }
}

fn strip_comment(line: &str) -> &str {
    let mut in_single = false;
    let mut in_double = false;
    let mut escaped = false;
    for (idx, ch) in line.char_indices() {
        if escaped {
            escaped = false;
            continue;
        }
        match ch {
            '\\' if in_double => escaped = true,
            '"' if !in_single => in_double = !in_double,
            '\'' if !in_double => in_single = !in_single,
            '#' if !in_single && !in_double => return &line[..idx],
            _ => {}
        }
    }
    line
}

fn unquote(val: &str) -> String {
    let trimmed = val.trim();
    if trimmed.len() >= 2
        && ((trimmed.starts_with('"') && trimmed.ends_with('"'))
            || (trimmed.starts_with('\'') && trimmed.ends_with('\'')))
    {
        trimmed[1..trimmed.len() - 1].to_string()
    } else {
        trimmed.to_string()
    }
}

fn parse_bool(val: &str) -> Option<bool> {
    match val.trim() {
        "true" => Some(true),
        "false" => Some(false),
        _ => None,
    }
}

impl Config {
    /// Load `xeon.toml` from the current directory, falling back to defaults if absent.
    pub fn load_or_default() -> Self {
        match fs::read_to_string("xeon.toml") {
            Ok(text) => Self::parse(&text).unwrap_or_else(|e| {
                eprintln!("⚠️  Warning: failed to parse xeon.toml ({}); using defaults.", e);
                Self::default()
            }),
            Err(_) => Self::default(),
        }
    }

    /// Parse a subset of TOML sufficient for `xeon.toml`.
    pub fn parse(text: &str) -> Result<Self, String> {
        let mut cfg = Config::default();
        let mut section = String::new();

        for (line_no, raw) in text.lines().enumerate() {
            let line = strip_comment(raw).trim();
            if line.is_empty() {
                continue;
            }
            if line.starts_with('[') && line.ends_with(']') {
                section = line[1..line.len() - 1].trim().to_string();
                if section == "router" {
                    cfg.router.enabled = true;
                }
                continue;
            }
            let Some((raw_key, raw_val)) = line.split_once('=') else {
                return Err(format!("Invalid syntax on line {}: {}", line_no + 1, line));
            };
            let key = unquote(raw_key);
            let val = raw_val.trim();

            match section.as_str() {
                "package" => match key.as_str() {
                    "name" => cfg.package.name = unquote(val),
                    "version" => cfg.package.version = unquote(val),
                    "target" => cfg.package.target = unquote(val),
                    _ => {}
                },
                "dependencies" => {
                    cfg.dependencies.insert(key, unquote(val));
                }
                "dev" => match key.as_str() {
                    "port" => {
                        cfg.dev.port = val
                            .parse::<u16>()
                            .map_err(|_| format!("Invalid port on line {}: {}", line_no + 1, val))?;
                    }
                    "hmr" => {
                        cfg.dev.hmr = parse_bool(val).ok_or_else(|| {
                            format!("Invalid boolean for hmr on line {}: {}", line_no + 1, val)
                        })?;
                    }
                    _ => {}
                },
                "build" => match key.as_str() {
                    "minify" => {
                        cfg.build.minify = parse_bool(val).ok_or_else(|| {
                            format!("Invalid boolean for minify on line {}: {}", line_no + 1, val)
                        })?;
                    }
                    "sourcemaps" => {
                        cfg.build.sourcemaps = parse_bool(val).ok_or_else(|| {
                            format!(
                                "Invalid boolean for sourcemaps on line {}: {}",
                                line_no + 1,
                                val
                            )
                        })?;
                    }
                    _ => {}
                },
                "router" => match key.as_str() {
                    "enabled" => {
                        cfg.router.enabled = parse_bool(val).ok_or_else(|| {
                            format!("Invalid boolean for enabled on line {}: {}", line_no + 1, val)
                        })?;
                    }
                    "mode" => cfg.router.mode = unquote(val),
                    _ => {}
                },
                _ => {}
            }
        }

        Ok(cfg)
    }

    pub fn dev_port(&self) -> u16 {
        self.dev.port
    }

    pub fn dev_hmr(&self) -> bool {
        self.dev.hmr
    }

    pub fn build_minify(&self) -> bool {
        self.build.minify
    }

    pub fn build_sourcemaps(&self) -> bool {
        self.build.sourcemaps
    }

    pub fn router_enabled(&self) -> bool {
        self.router.enabled
    }
}
