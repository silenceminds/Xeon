mod build;
mod config;
mod dev_server;
mod templates;

use std::collections::{BTreeMap, HashMap, HashSet};
use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::thread;
use std::time::{Duration, SystemTime};

use config::Config;
use dev_server::HmrHub;
use xeon_ast::{AstNode, ComponentNode, ImportNode, XeonGenerator};
use xeon_codegen_js::VanillaJsGenerator;
use xeon_lexer::Lexer;
use xeon_parser::{ParseError, Parser};

const MAIN_ENTRY: &str = "src/main.xeon";
const DEFAULT_ENTRY: &str = "src/App.xeon";
const DEFAULT_BUNDLE: &str = "bundle_App.js";
const DIST_DIR: &str = "dist";

fn print_diagnostic(file_path: &Path, source: &str, err: &ParseError) {
    eprintln!("\n❌ error: {}", err.message);
    eprintln!("  --> {}:{}:{}", file_path.display(), err.line, err.col);
    let lines: Vec<&str> = source.lines().collect();
    if err.line > 0 && err.line <= lines.len() {
        let code_line = lines[err.line - 1];
        eprintln!("   |");
        eprintln!("{:>3} | {}", err.line, code_line);
        eprintln!(
            "   | {}^{}",
            " ".repeat(err.col.saturating_sub(1)),
            "-".repeat(5)
        );
    }
    eprintln!();
}

fn append_xeon_extension(mut path: PathBuf) -> PathBuf {
    if path.extension().and_then(|e| e.to_str()) != Some("xeon") {
        let mut os = path.into_os_string();
        os.push(".xeon");
        path = PathBuf::from(os);
    }
    path
}

fn merge_external_import(
    import: ImportNode,
    merged: &mut Vec<ImportNode>,
    module_index: &mut HashMap<String, usize>,
) {
    if let Some(&idx) = module_index.get(&import.module) {
        let existing = &mut merged[idx].items;
        for item in import.items {
            if !existing.contains(&item) {
                existing.push(item);
            }
        }
    } else {
        let mut unique_items = Vec::new();
        for item in import.items {
            if !unique_items.contains(&item) {
                unique_items.push(item);
            }
        }
        let idx = merged.len();
        module_index.insert(import.module.clone(), idx);
        merged.push(ImportNode {
            items: unique_items,
            module: import.module,
        });
    }
}

fn resolve_and_parse(
    file_path: &Path,
    visited: &mut HashSet<PathBuf>,
    seen_components: &mut HashSet<String>,
    parsed_components: &mut Vec<ComponentNode>,
    import_index: &mut HashMap<String, usize>,
    resolved_imports: &mut Vec<ImportNode>,
) -> Result<String, String> {
    let canonical = fs::canonicalize(file_path).unwrap_or_else(|_| file_path.to_path_buf());
    if !visited.insert(canonical) {
        return Ok(String::new());
    }

    let source_code = fs::read_to_string(file_path)
        .map_err(|e| format!("Failed to resolve module {}: {}", file_path.display(), e))?;
    let lexer = Lexer::new(&source_code);
    let mut parser = Parser::new(lexer);

    match parser.parse_program() {
        Ok(AstNode::Program {
            imports,
            components,
        }) => {
            // Entry file is parsed first, so appending before recursing keeps the
            // entry component at index 0 and gives entry definitions priority.
            for comp in components {
                if seen_components.insert(comp.name.clone()) {
                    parsed_components.push(comp);
                }
            }
            for import in imports {
                if import.module.starts_with("./") || import.module.starts_with("../") {
                    let base_dir = file_path.parent().unwrap_or_else(|| Path::new(""));
                    let dep_path = append_xeon_extension(base_dir.join(&import.module));
                    resolve_and_parse(
                        &dep_path,
                        visited,
                        seen_components,
                        parsed_components,
                        import_index,
                        resolved_imports,
                    )?;
                } else {
                    merge_external_import(import, resolved_imports, import_index);
                }
            }
            Ok(source_code)
        }
        Err(err) => {
            print_diagnostic(file_path, &source_code, &err);
            Err(format!("Parse error in {}", file_path.display()))
        }
    }
}

fn load_entry(entry_path: &Path) -> Result<(AstNode, String), String> {
    let mut visited = HashSet::new();
    let mut seen_components = HashSet::new();
    let mut all_components = Vec::new();
    let mut import_index = HashMap::new();
    let mut all_imports = Vec::new();
    let entry_source = resolve_and_parse(
        entry_path,
        &mut visited,
        &mut seen_components,
        &mut all_components,
        &mut import_index,
        &mut all_imports,
    )?;
    Ok((
        AstNode::Program {
            imports: all_imports,
            components: all_components,
        },
        entry_source,
    ))
}

fn compile_entry(entry_path: &Path) -> Result<(String, String), String> {
    let (ast, entry_source) = load_entry(entry_path)?;
    let generator = VanillaJsGenerator;
    let js = generator
        .generate(&ast)
        .map_err(|e| format!("Codegen error: {}", e))?;
    Ok((js, entry_source))
}

fn copy_file(src: &Path, dst: &Path) -> Result<(), String> {
    if let Some(parent) = dst.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create dir {}: {}", parent.display(), e))?;
    }
    fs::copy(src, dst)
        .map_err(|e| format!("Failed to copy {} -> {}: {}", src.display(), dst.display(), e))?;
    Ok(())
}

/// Recursively copy all files matching `extension` from `src_dir` into `dst_dir`
/// in deterministic sorted order, preserving relative subdirectories.
fn copy_tree_by_ext(src_dir: &Path, dst_dir: &Path, extension: &str) -> Result<usize, String> {
    if !src_dir.is_dir() {
        return Ok(0);
    }
    let mut entries: Vec<PathBuf> = fs::read_dir(src_dir)
        .map_err(|e| format!("Failed to read dir {}: {}", src_dir.display(), e))?
        .filter_map(|res| res.ok().map(|e| e.path()))
        .collect();
    entries.sort();

    let mut copied = 0;
    for path in entries {
        if path.is_dir() {
            if let Some(name) = path.file_name() {
                copied += copy_tree_by_ext(&path, &dst_dir.join(name), extension)?;
            }
        } else if path.extension().and_then(|e| e.to_str()) == Some(extension) {
            if let Some(name) = path.file_name() {
                copy_file(&path, &dst_dir.join(name))?;
                copied += 1;
            }
        }
    }
    Ok(copied)
}

/// Locate the root `packages/` directory relative to CWD or the `xeonc` executable.
fn find_packages_root() -> Result<PathBuf, String> {
    let cwd_candidate = PathBuf::from("packages");
    if cwd_candidate.is_dir() {
        return Ok(cwd_candidate);
    }
    if let Ok(exe_path) = env::current_exe() {
        let mut dir = exe_path.parent();
        while let Some(d) = dir {
            let candidate = d.join("packages");
            if candidate.is_dir() {
                return Ok(candidate);
            }
            dir = d.parent();
        }
    }
    Err("Could not locate `packages/` directory (checked CWD and executable ancestors)."
        .to_string())
}

fn copy_assets(dist_dir: &Path) -> Result<bool, String> {
    let packages_root = find_packages_root()?;

    // 1. Copy @xeon/runtime
    let runtime_src = packages_root.join("xeon-runtime/src/xeon-runtime.js");
    copy_file(&runtime_src, &dist_dir.join("xeon-runtime/xeon-runtime.js"))?;

    // 2. Copy all JS files under packages/xeon-ui/src/ (preserving components/ subdirs)
    let ui_src_dir = packages_root.join("xeon-ui/src");
    let ui_dst_dir = dist_dir.join("xeon-ui");
    let ui_js_count = copy_tree_by_ext(&ui_src_dir, &ui_dst_dir, "js")?;
    if ui_js_count == 0 {
        return Err(format!(
            "No JS files found in {} — cannot bundle @xeon/ui.",
            ui_src_dir.display()
        ));
    }

    // 3. Copy global stylesheets
    for css_name in ["globals.css", "palettes.css", "animations.css"] {
        let css_src = ui_src_dir.join("styles").join(css_name);
        if css_src.is_file() {
            copy_file(&css_src, &ui_dst_dir.join("styles").join(css_name))?;
        }
    }

    // 4. Copy optional @xeon/agents, @xeon/lib, and @xeon/zoo JS trees
    for (pkg_dir, dist_sub) in [
        ("xeon-agents/src", "xeon-agents"),
        ("xeon-lib/src", "xeon-lib"),
        ("xeon-zoo/src", "xeon-zoo"),
    ] {
        let src_dir = packages_root.join(pkg_dir);
        if src_dir.is_dir() {
            copy_tree_by_ext(&src_dir, &dist_dir.join(dist_sub), "js")?;
        }
    }

    // 5. Copy @xeon/router if present
    let router_src = packages_root.join("xeon-router/src/xeon-router.js");
    let router_present = router_src.is_file();
    if router_present {
        copy_file(&router_src, &dist_dir.join("xeon-router/xeon-router.js"))?;
    }

    Ok(router_present)
}

fn write_outputs(
    js: &str,
    entry_path: &Path,
    entry_source: &str,
    dist_dir: &Path,
    bundle_name: &str,
    cfg: &Config,
    hmr: bool,
) -> Result<(), String> {
    let entry_display = entry_path.display().to_string();
    build::write_optimized_outputs(js, dist_dir, bundle_name, &entry_display, entry_source, cfg)?;

    let router_present = copy_assets(dist_dir)?;
    let router_enabled = cfg.router_enabled() && router_present;

    let html = dev_server::generate_index_html(bundle_name, router_enabled, hmr);
    let html_path = dist_dir.join("index.html");
    fs::write(&html_path, html)
        .map_err(|e| format!("Failed to write {}: {}", html_path.display(), e))?;
    Ok(())
}

fn snapshot_dir(dir: &Path, map: &mut BTreeMap<PathBuf, SystemTime>) {
    if !dir.is_dir() {
        return;
    }
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                snapshot_dir(&path, map);
            } else if path.extension().and_then(|e| e.to_str()) == Some("xeon") {
                if let Ok(meta) = fs::metadata(&path) {
                    if let Ok(modified) = meta.modified() {
                        map.insert(path, modified);
                    }
                }
            }
        }
    }
}

fn build_once(entry_path: &Path, cfg: &Config, hmr: bool) -> Result<(), String> {
    let (js, entry_source) = compile_entry(entry_path)?;
    write_outputs(
        &js,
        entry_path,
        &entry_source,
        Path::new(DIST_DIR),
        DEFAULT_BUNDLE,
        cfg,
        hmr,
    )
}

fn build_command(entry_path: &Path, cfg: &Config) -> Result<(), String> {
    println!("🔄 Building {} ...", entry_path.display());
    build_once(entry_path, cfg, false)?;
    println!("✅ Build complete -> {}/{}", DIST_DIR, DEFAULT_BUNDLE);
    println!("   Open {}/index.html in your browser to view the app.", DIST_DIR);
    Ok(())
}

fn dev_command(entry_path: &Path, cfg: &Config, once: bool) -> Result<(), String> {
    let hmr = !once && cfg.dev_hmr();
    println!("🔄 Initial build ({}) ...", entry_path.display());
    build_once(entry_path, cfg, hmr)?;
    println!("✅ Build complete -> {}/{}", DIST_DIR, DEFAULT_BUNDLE);

    if once {
        return Ok(());
    }

    let hub = HmrHub::new();
    let watch_dir = entry_path
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .unwrap_or_else(|| Path::new("src"))
        .to_path_buf();

    // Lightweight cross-platform polling watcher on `src/` (or entry directory).
    let watcher_entry = entry_path.to_path_buf();
    let watcher_cfg = cfg.clone();
    let watcher_hub = Arc::clone(&hub);
    thread::spawn(move || {
        let mut last = BTreeMap::new();
        snapshot_dir(&watch_dir, &mut last);
        loop {
            thread::sleep(Duration::from_millis(500));
            let mut current = BTreeMap::new();
            snapshot_dir(&watch_dir, &mut current);
            if current != last {
                last = current;
                println!("🔁 Change detected, rebuilding...");
                match build_once(&watcher_entry, &watcher_cfg, hmr) {
                    Ok(()) => {
                        println!("✅ Rebuild complete.");
                        if hmr {
                            watcher_hub.broadcast();
                        }
                    }
                    Err(e) => eprintln!("❌ Rebuild failed: {}", e),
                }
            }
        }
    });

    let dist_dir = Path::new(DIST_DIR);
    let router_enabled = cfg.router_enabled() && dist_dir.join("xeon-router/xeon-router.js").is_file();
    dev_server::run_dev_server(cfg.dev_port(), hub, dist_dir, router_enabled, hmr, DEFAULT_BUNDLE)
}

fn parse_template_arg(args: &[String]) -> Option<&str> {
    let mut iter = args.iter();
    while let Some(arg) = iter.next() {
        if let Some(val) = arg.strip_prefix("--template=") {
            return Some(val);
        }
        if arg == "--template" {
            return iter.next().map(String::as_str);
        }
    }
    None
}

fn parse_entry_arg(args: &[String]) -> PathBuf {
    for arg in args.iter().skip(2) {
        if !arg.starts_with('-') {
            return PathBuf::from(arg);
        }
    }
    let main_entry = Path::new(MAIN_ENTRY);
    if main_entry.is_file() {
        main_entry.to_path_buf()
    } else {
        PathBuf::from(DEFAULT_ENTRY)
    }
}

fn print_usage() {
    println!("Usage:");
    println!("  xeonc init [--template <minimal|dashboard|landing>]");
    println!("                      Initialize a new project (xeon.toml & src/App.xeon)");
    println!("  xeonc build [file]  Compile project (auto: src/main.xeon, else src/App.xeon)");
    println!("  xeonc dev [file] [--once]");
    println!("                      Build, watch src/**/*.xeon for changes, and serve dist/");
    println!("  --target=wasm       Optional flag (not yet implemented)");
}

fn main() {
    let args: Vec<String> = env::args().collect();
    let command = args.get(1).map(String::as_str).unwrap_or("help");
    let target_wasm = args.iter().any(|a| a == "--target=wasm");

    println!("🚀 xeonc v0.1.0 - The Xeon Toolchain");

    let result = match command {
        "init" => templates::init_project(parse_template_arg(&args)),
        "build" => {
            if target_wasm {
                println!("⚠️  Wasm target not yet implemented for vanilla JS output.");
                Ok(())
            } else {
                let cfg = Config::load_or_default();
                let entry = parse_entry_arg(&args);
                build_command(&entry, &cfg)
            }
        }
        "dev" => {
            if target_wasm {
                println!("⚠️  Dev server targets JS. Ignoring --target=wasm.");
            }
            let cfg = Config::load_or_default();
            let entry = parse_entry_arg(&args);
            let once = args.iter().any(|a| a == "--once");
            dev_command(&entry, &cfg, once)
        }
        _ => {
            print_usage();
            Ok(())
        }
    };

    if let Err(e) = result {
        eprintln!("❌ {}", e);
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_config_parse() {
        let toml = r#"
[package]
name = "demo"
version = "0.2.0"
target = "js"

[dependencies]
"@xeon/ui" = "latest"

[dev]
port = 4173
hmr = false # disable hmr

[build]
minify = true
sourcemaps = false

[router]
mode = "history"
"#;
        let cfg = Config::parse(toml).expect("config should parse");
        assert_eq!(cfg.package.name, "demo");
        assert_eq!(cfg.dev_port(), 4173);
        assert!(!cfg.dev_hmr());
        assert!(cfg.build_minify());
        assert!(!cfg.build_sourcemaps());
        assert!(cfg.router_enabled());
        assert_eq!(cfg.router.mode, "history");
    }

    #[test]
    fn test_minify_preserves_division_and_strips_comments() {
        let js = r#"
// line comment
const a = 10 / 2; /* block comment */
const url = "https://example.com/path";
return a;
"#;
        let min = build::minify_js(js);
        assert!(!min.contains("line comment"));
        assert!(!min.contains("block comment"));
        assert!(min.contains("10/2"), "division must be preserved: {min}");
        assert!(min.contains("\"https://example.com/path\""), "URL in string must be preserved: {min}");
        assert!(min.contains("return a;"), "keyword spacing must be preserved: {min}");
    }

    #[test]
    fn test_source_map_escaping() {
        let map = build::generate_source_map("line1\nline2\n", "src\\App.xeon", "a = \"hi\"\n\tb\r\n");
        assert!(map.contains("\"sources\":[\"src/App.xeon\"]"), "got: {map}");
        assert!(map.contains("\\\"hi\\\"\\n\\tb\\r\\n"), "got: {map}");
        assert!(!map.contains('\n'), "JSON output must not contain raw newlines");
    }

    #[test]
    fn test_index_html_contract() {
        let html = dev_server::generate_index_html("bundle_App.js", true, true);
        assert!(html.contains(r#"<div id="app"></div>"#));
        assert!(html.contains(r#"<link rel="stylesheet" href="./xeon-ui/styles/globals.css">"#));
        assert!(html.contains(r#"<link rel="stylesheet" href="./xeon-ui/styles/palettes.css">"#));
        assert!(html.contains(r#"<link rel="stylesheet" href="./xeon-ui/styles/animations.css">"#));
        assert!(html.contains(r#""@xeon/runtime": "./xeon-runtime/xeon-runtime.js""#));
        assert!(html.contains(r#""@xeon/ui": "./xeon-ui/xeon-ui.js""#));
        assert!(html.contains(r#""@xeon/router": "./xeon-router/xeon-router.js""#));
        assert!(html.contains(r#""@xeon/agents": "./xeon-agents/xeon-agents.js""#));
        assert!(html.contains(r#""@xeon/lib": "./xeon-lib/xeon-lib.js""#));
        assert!(html.contains(r#""@xeon/zoo": "./xeon-zoo/zoo.js""#));
        assert!(html.contains(r#"<script type="module" src="./bundle_App.js"></script>"#));
    }

    #[test]
    fn test_append_xeon_extension() {
        assert_eq!(
            append_xeon_extension(PathBuf::from("./sub.dir/Card")),
            PathBuf::from("./sub.dir/Card.xeon")
        );
        assert_eq!(
            append_xeon_extension(PathBuf::from("./Card.xeon")),
            PathBuf::from("./Card.xeon")
        );
    }

    #[test]
    fn test_multifile_merge_dedup_and_entry_first() {
        let base = env::temp_dir().join(format!("xeonc_multifile_test_{}", std::process::id()));
        let comps_dir = base.join("components");
        fs::create_dir_all(&comps_dir).expect("create temp dirs");

        let main_path = base.join("main.xeon");
        let layout_path = base.join("layout.xeon");
        let hero_path = comps_dir.join("Hero.xeon");

        fs::write(
            &main_path,
            r#"import { Container, Button } from "@xeon/ui";
import { Layout } from "./layout";
import { Hero } from "./components/Hero";

component Main() {
    return <Container><Layout><Hero /></Layout></Container>;
}
"#,
        )
        .unwrap();

        fs::write(
            &layout_path,
            r#"import { Container, Stack, Button } from "@xeon/ui";
import { Hero } from "./components/Hero.xeon";

component Layout() {
    return <Container><Stack><Button>Nav</Button><Hero /></Stack></Container>;
}
"#,
        )
        .unwrap();

        fs::write(
            &hero_path,
            r#"import { Text, Button } from "@xeon/ui";

component Hero() {
    return <Text>Hero</Text>;
}

component Layout() {
    return <Text>DuplicateShouldBeIgnored</Text>;
}
"#,
        )
        .unwrap();

        let (ast, _src) = load_entry(&main_path).expect("load_entry should succeed");
        let _ = fs::remove_dir_all(&base);

        let AstNode::Program {
            imports,
            components,
        } = ast;

        // Only external @xeon/ui import remains, merged once with deduplicated symbols in order.
        assert_eq!(imports.len(), 1, "expected 1 merged import, got {imports:?}");
        assert_eq!(imports[0].module, "@xeon/ui");
        assert_eq!(imports[0].items, vec!["Container", "Button", "Stack", "Text"]);

        // Entry component Main is FIRST; duplicate Layout from Hero.xeon is ignored.
        let names: Vec<&str> = components.iter().map(|c| c.name.as_str()).collect();
        assert_eq!(names, vec!["Main", "Layout", "Hero"]);
    }
}
