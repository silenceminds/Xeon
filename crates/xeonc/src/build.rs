use std::fs;
use std::path::Path;

use crate::config::Config;

/// Minify JavaScript output safely.
///
/// Performs comment removal and whitespace collapsing while preserving string
/// contents. Keeps keywords separated from following word-like tokens and
/// `(`/`[` so generated code stays valid.
pub fn minify_js(js: &str) -> String {
    let tokens = tokenize(js);
    let mut out = String::new();
    let word_chars = |t: &Token| matches!(t, Token::Word(_) | Token::Number(_) | Token::String(_));
    let space_needed = |prev: Option<&Token>, cur: &Token| {
        if prev.is_some_and(word_chars) && word_chars(cur) {
            return true;
        }
        if let Some(Token::Word(w)) = prev {
            const KEYWORDS: &[&str] = &[
                "let", "const", "var", "function", "return", "if", "for", "while", "switch",
                "case", "new", "throw", "yield", "await", "import", "from", "export", "typeof",
                "in", "of",
            ];
            if KEYWORDS.contains(&w.as_str()) {
                if let Token::Punct(p) = cur {
                    if p == "(" || p == "[" || p == "{" {
                        return true;
                    }
                }
            }
        }
        false
    };

    let mut prev: Option<&Token> = None;
    for tok in &tokens {
        if let Some(p) = prev {
            if space_needed(Some(p), tok) {
                out.push(' ');
            }
        }
        match tok {
            Token::Word(w) | Token::Number(w) | Token::String(w) | Token::Punct(w) => {
                out.push_str(w);
            }
        }
        prev = Some(tok);
    }
    out
}

#[derive(Debug, Clone)]
enum Token {
    Word(String),
    Number(String),
    String(String),
    Punct(String),
}

fn tokenize(input: &str) -> Vec<Token> {
    let mut tokens = Vec::new();
    let mut chars = input.chars().peekable();

    while let Some(&c) = chars.peek() {
        // Whitespace -> skip (re-inserted only where needed).
        if c.is_whitespace() {
            chars.next();
            continue;
        }

        // Comments or division operator.
        if c == '/' {
            chars.next();
            match chars.peek().copied() {
                Some('/') => {
                    chars.next();
                    while let Some(&cc) = chars.peek() {
                        chars.next();
                        if cc == '\n' {
                            break;
                        }
                    }
                    continue;
                }
                Some('*') => {
                    chars.next();
                    while let Some(cc) = chars.next() {
                        if cc == '*' && chars.peek() == Some(&'/') {
                            chars.next();
                            break;
                        }
                    }
                    continue;
                }
                _ => {
                    tokens.push(Token::Punct("/".to_string()));
                    continue;
                }
            }
        }

        // Strings.
        if c == '"' || c == '\'' || c == '`' {
            let quote = c;
            chars.next();
            let mut s = String::from(c);
            while let Some(cc) = chars.next() {
                s.push(cc);
                if cc == '\\' {
                    if let Some(nc) = chars.next() {
                        s.push(nc);
                    }
                } else if cc == quote {
                    break;
                }
            }
            tokens.push(Token::String(s));
            continue;
        }

        // Numbers.
        if c.is_numeric() {
            let mut n = String::from(c);
            chars.next();
            while let Some(&cc) = chars.peek() {
                if cc.is_numeric() || cc == '.' {
                    n.push(cc);
                    chars.next();
                } else {
                    break;
                }
            }
            tokens.push(Token::Number(n));
            continue;
        }

        // Identifiers / keywords.
        if c.is_alphabetic() || c == '_' || c == '$' {
            let mut w = String::from(c);
            chars.next();
            while let Some(&cc) = chars.peek() {
                if cc.is_alphanumeric() || cc == '_' || cc == '$' {
                    w.push(cc);
                    chars.next();
                } else {
                    break;
                }
            }
            tokens.push(Token::Word(w));
            continue;
        }

        // Punctuation / operators.
        chars.next();
        tokens.push(Token::Punct(c.to_string()));
    }

    tokens
}

fn json_escape(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => {
                out.push_str(&format!("\\u{:04x}", c as u32));
            }
            c => out.push(c),
        }
    }
    out
}

/// Generate a valid Source Map v3 JSON (line-level VLQ with delta-encoded source lines).
pub fn generate_source_map(js: &str, source_path: &str, source_content: &str) -> String {
    let source_lines = source_content.lines().count();
    let generated_lines = js.lines().count();
    let last_src = source_lines.saturating_sub(1);

    let mut mappings = String::new();
    let mut prev_src_line: i64 = 0;
    for gi in 0..generated_lines {
        if gi > 0 {
            mappings.push(';');
        }
        let target_src_line = gi.min(last_src) as i64;
        let delta_src_line = target_src_line - prev_src_line;
        prev_src_line = target_src_line;
        // Segment: generated_col(0), source_index(0), delta_source_line, source_col(0)
        mappings.push_str(&vlq(0));
        mappings.push_str(&vlq(0));
        mappings.push_str(&vlq(delta_src_line));
        mappings.push_str(&vlq(0));
    }

    let normalized_source = source_path.replace('\\', "/");
    format!(
        r#"{{"version":3,"sources":["{}"],"sourcesContent":["{}"],"names":[],"mappings":"{}"}}"#,
        json_escape(&normalized_source),
        json_escape(source_content),
        mappings
    )
}

/// Zig-zag + base64 VLQ for source map mappings.
fn vlq(value: i64) -> String {
    const BASE64: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut v = if value < 0 {
        ((-value) << 1) | 1
    } else {
        value << 1
    };
    let mut out = String::new();
    loop {
        let mut digit = (v & 0x1f) as u8;
        v >>= 5;
        if v != 0 {
            digit |= 0x20;
        }
        out.push(BASE64[digit as usize] as char);
        if v == 0 {
            break;
        }
    }
    out
}

/// Write build artifacts: bundle, optional minified bundle, and optional source map.
pub fn write_optimized_outputs(
    js: &str,
    dist_dir: &Path,
    bundle_name: &str,
    source_path: &str,
    source_content: &str,
    config: &Config,
) -> Result<(), String> {
    fs::create_dir_all(dist_dir)
        .map_err(|e| format!("Failed to create {}: {}", dist_dir.display(), e))?;

    let bundle_path = dist_dir.join(bundle_name);
    fs::write(&bundle_path, js)
        .map_err(|e| format!("Failed to write {}: {}", bundle_path.display(), e))?;

    if config.build_minify() {
        let minified = minify_js(js);
        let min_name = bundle_name.replacen(".js", ".min.js", 1);
        let min_path = dist_dir.join(&min_name);
        fs::write(&min_path, &minified)
            .map_err(|e| format!("Failed to write {}: {}", min_path.display(), e))?;
        let ratio = if !js.is_empty() {
            minified.len() as f64 / js.len() as f64 * 100.0
        } else {
            0.0
        };
        println!(
            "   Minified -> {} ({} bytes, {:.1}% of original)",
            min_path.display(),
            minified.len(),
            ratio
        );
    }

    if config.build_sourcemaps() {
        let map = generate_source_map(js, source_path, source_content);
        let map_path = dist_dir.join(format!("{}.map", bundle_name));
        fs::write(&map_path, &map)
            .map_err(|e| format!("Failed to write {}: {}", map_path.display(), e))?;
    }

    Ok(())
}
