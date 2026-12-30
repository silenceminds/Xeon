use std::fs;
use std::io::{Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::path::Path;
use std::sync::{mpsc, Arc, Mutex};
use std::thread;

/// Broadcasts hot-reload notifications to every connected browser client.
pub struct HmrHub {
    senders: Mutex<Vec<mpsc::Sender<()>>>,
}

impl HmrHub {
    pub fn new() -> Arc<Self> {
        Arc::new(HmrHub {
            senders: Mutex::new(Vec::new()),
        })
    }

    /// Register a new SSE client. Returns a receiver the client thread waits on.
    pub fn subscribe(&self) -> mpsc::Receiver<()> {
        let (tx, rx) = mpsc::channel();
        if let Ok(mut senders) = self.senders.lock() {
            senders.push(tx);
        }
        rx
    }

    /// Notify all connected clients that a reload is due. Dead senders are dropped.
    pub fn broadcast(&self) {
        if let Ok(mut senders) = self.senders.lock() {
            senders.retain(|tx| tx.send(()).is_ok());
        }
    }
}

fn content_type(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|ext| ext.to_str())
        .map(|s| s.to_ascii_lowercase())
        .as_deref()
    {
        Some("html") => "text/html; charset=utf-8",
        Some("js") | Some("mjs") => "application/javascript; charset=utf-8",
        Some("css") => "text/css; charset=utf-8",
        Some("json") | Some("map") => "application/json; charset=utf-8",
        Some("png") => "image/png",
        Some("jpg") | Some("jpeg") => "image/jpeg",
        Some("gif") => "image/gif",
        Some("svg") => "image/svg+xml",
        Some("ico") => "image/x-icon",
        Some("woff2") => "font/woff2",
        Some("woff") => "font/woff",
        Some("txt") => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

/// Generate the `dist/index.html` entry point with stylesheet, import map, `#app` mount,
/// module bundle script, and optional router/HMR scripts.
pub fn generate_index_html(bundle_name: &str, router: bool, hmr: bool) -> String {
    let router_script = if router {
        "    <script src=\"./xeon-router/xeon-router.js\"></script>\n"
    } else {
        ""
    };
    let hmr_script = if hmr {
        r#"    <script>
      (function () {
        try {
          var es = new EventSource('/__xeon_hmr');
          es.onmessage = function () {
            console.log('[xeon] HMR reload triggered');
            window.location.reload();
          };
          es.onerror = function () {
            es.close();
          };
        } catch (e) {
          console.warn('[xeon] HMR not available', e);
        }
      })();
    </script>
"#
    } else {
        ""
    };

    format!(
        r#"<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Xeon App</title>
    <link rel="stylesheet" href="./xeon-ui/styles/globals.css">
    <link rel="stylesheet" href="./xeon-ui/styles/palettes.css">
    <link rel="stylesheet" href="./xeon-ui/styles/animations.css">
    <script type="importmap">
    {{
        "imports": {{
            "@xeon/runtime": "./xeon-runtime/xeon-runtime.js",
            "@xeon/ui": "./xeon-ui/xeon-ui.js",
            "@xeon/router": "./xeon-router/xeon-router.js",
            "@xeon/agents": "./xeon-agents/xeon-agents.js",
            "@xeon/lib": "./xeon-lib/xeon-lib.js",
            "@xeon/zoo": "./xeon-zoo/zoo.js"
        }}
    }}
    </script>
</head>
<body>
    <div id="app"></div>
{router_script}    <script type="module" src="./{bundle_name}"></script>
{hmr_script}</body>
</html>
"#,
        bundle_name = bundle_name,
        router_script = router_script,
        hmr_script = hmr_script
    )
}

fn send_404(stream: &mut dyn Write) -> std::io::Result<()> {
    let body = b"404 Not Found";
    let response = format!(
        "HTTP/1.1 404 Not Found\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        body.len()
    );
    stream.write_all(response.as_bytes())?;
    stream.write_all(body)
}

fn serve_file(stream: &mut dyn Write, dist_root: &Path, request_path: &str) -> std::io::Result<()> {
    let clean = request_path
        .split('?')
        .next()
        .unwrap_or("")
        .split('#')
        .next()
        .unwrap_or("")
        .trim_start_matches('/');

    // Reject empty or parent-traversal paths before touching the filesystem.
    if clean.is_empty() || clean.contains("..") {
        return send_404(stream);
    }

    let candidate = dist_root.join(clean);
    let Ok(canonical_root) = fs::canonicalize(dist_root) else {
        return send_404(stream);
    };
    let Ok(canonical_target) = fs::canonicalize(&candidate) else {
        return send_404(stream);
    };
    if !canonical_target.starts_with(&canonical_root) || !canonical_target.is_file() {
        return send_404(stream);
    }

    match fs::read(&canonical_target) {
        Ok(body) => {
            let ct = content_type(&canonical_target);
            let response = format!(
                "HTTP/1.1 200 OK\r\nContent-Type: {}\r\nContent-Length: {}\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n",
                ct,
                body.len()
            );
            stream.write_all(response.as_bytes())?;
            stream.write_all(&body)?;
        }
        Err(_) => {
            send_404(stream)?;
        }
    }
    Ok(())
}

fn handle_sse(stream: &mut dyn Write, rx: mpsc::Receiver<()>) -> std::io::Result<()> {
    let headers = "HTTP/1.1 200 OK\r\n\
                   Content-Type: text/event-stream\r\n\
                   Cache-Control: no-cache\r\n\
                   Connection: keep-alive\r\n\
                   Access-Control-Allow-Origin: *\r\n\
                   X-Accel-Buffering: no\r\n\r\n";
    stream.write_all(headers.as_bytes())?;
    stream.flush()?;

    while rx.recv().is_ok() {
        if stream.write_all(b"data: reload\n\n").is_err() {
            break;
        }
        if stream.flush().is_err() {
            break;
        }
    }
    Ok(())
}

fn handle_request(
    stream: &mut TcpStream,
    hub: &Arc<HmrHub>,
    dist_dir: &Path,
    router: bool,
    hmr: bool,
    bundle_name: &str,
) {
    let mut buffer = [0u8; 4096];
    let n = match stream.read(&mut buffer) {
        Ok(0) | Err(_) => return,
        Ok(n) => n,
    };

    let request = String::from_utf8_lossy(&buffer[..n]);
    let first = request.lines().next().unwrap_or("");
    let parts: Vec<&str> = first.split_whitespace().collect();
    if parts.len() < 2 {
        let _ = stream.write_all(b"HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
        return;
    }

    let raw_target = parts[1];
    let path_only = raw_target
        .split('?')
        .next()
        .unwrap_or("/")
        .split('#')
        .next()
        .unwrap_or("/");

    if hmr && path_only == "/__xeon_hmr" {
        let rx = hub.subscribe();
        let _ = handle_sse(stream, rx);
        return;
    }

    if path_only == "/" || path_only.is_empty() || path_only == "/index.html" {
        let html = generate_index_html(bundle_name, router, hmr);
        let body = html.as_bytes();
        let response = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n",
            body.len()
        );
        let _ = stream.write_all(response.as_bytes());
        let _ = stream.write_all(body);
        return;
    }

    let _ = serve_file(stream, dist_dir, path_only);
}

/// Blocking HTTP dev server. Serves `dist/` on localhost with optional HMR via SSE.
pub fn run_dev_server(
    port: u16,
    hub: Arc<HmrHub>,
    dist_dir: &Path,
    router: bool,
    hmr: bool,
    bundle_name: &str,
) -> Result<(), String> {
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    let listener = TcpListener::bind(addr)
        .map_err(|e| format!("Failed to bind dev server to http://127.0.0.1:{}: {}", port, e))?;
    println!("🌐 Dev server running at http://localhost:{}", port);

    for stream in listener.incoming() {
        match stream {
            Ok(mut stream) => {
                let hub = Arc::clone(&hub);
                let dist_dir = dist_dir.to_path_buf();
                let bundle_name = bundle_name.to_string();
                thread::spawn(move || {
                    handle_request(&mut stream, &hub, &dist_dir, router, hmr, &bundle_name);
                });
            }
            Err(e) => eprintln!("⚠️  Connection error: {}", e),
        }
    }
    Ok(())
}
