// PC ↔ phone sync over the local network.
//
// While "Sync with your phone" is on, the desktop app runs a small HTTP
// server and answers a UDP broadcast so the phone can find it. The phone
// reads the PC's library through it, merges it with its own
// (src/sync/mergeLibrary.ts), writes the result back, and swaps the image
// files either side lacks. This side only moves data; it never merges.
//
// Every request carries the 6-digit code the PC shows. A wrong code costs
// a one-second wait, which keeps guessing it out of reach on a home network.

use crate::handlers::data::{read_split_data, write_split_data};
use crate::paths;
use crate::state::AppState;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::net::{SocketAddr, UdpSocket};
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, LazyLock, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};

/// The port the PC listens on (TCP for requests, UDP for discovery).
pub const SYNC_PORT: u16 = 47823;
const DISCOVER_MSG: &[u8] = b"OMNIO_DISCOVER";
const CODE_HEADER: &str = "x-omnio-code";

struct Running {
    http: Arc<tiny_http::Server>,
    stop: Arc<AtomicBool>,
    code: Arc<Mutex<String>>,
    port: u16,
}

static SERVER: LazyLock<Mutex<Option<Running>>> = LazyLock::new(|| Mutex::new(None));

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerInfo {
    running: bool,
    port: u16,
    addresses: Vec<String>,
    name: String,
    error: Option<String>,
}

fn device_name() -> String {
    std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .unwrap_or_else(|_| "Omnio".into())
}

/// This machine's address on the local network. Connecting a UDP socket
/// sends nothing; it only makes the OS pick the outgoing interface.
fn lan_address() -> Option<String> {
    let s = UdpSocket::bind("0.0.0.0:0").ok()?;
    s.connect("192.0.2.1:9").ok()?;
    Some(s.local_addr().ok()?.ip().to_string())
}

fn info(port: u16, error: Option<String>) -> ServerInfo {
    let running = error.is_none() && port != 0;
    ServerInfo {
        running,
        port,
        addresses: if running { lan_address().map(|ip| vec![format!("{ip}:{port}")]).unwrap_or_default() } else { vec![] },
        name: device_name(),
        error,
    }
}

/// Starts or stops the PC side. Calling it again while running only
/// updates the code.
#[tauri::command]
pub fn sync_server_set(app: AppHandle, enabled: bool, code: String) -> ServerInfo {
    let mut slot = SERVER.lock().expect("sync server lock");
    if !enabled {
        if let Some(r) = slot.take() {
            r.stop.store(true, Ordering::SeqCst);
            r.http.unblock();
        }
        return info(0, None);
    }
    if let Some(r) = slot.as_ref() {
        *r.code.lock().expect("sync code lock") = code;
        return info(r.port, None);
    }
    let http = match tiny_http::Server::http(("0.0.0.0", SYNC_PORT))
        .or_else(|_| tiny_http::Server::http(("0.0.0.0", 0)))
    {
        Ok(s) => Arc::new(s),
        Err(e) => return info(0, Some(e.to_string())),
    };
    let port = http.server_addr().to_ip().map(|a| a.port()).unwrap_or(SYNC_PORT);
    let stop = Arc::new(AtomicBool::new(false));
    let code = Arc::new(Mutex::new(code));

    {
        let (http, code, app) = (http.clone(), code.clone(), app.clone());
        std::thread::spawn(move || {
            for req in http.incoming_requests() {
                let expected = code.lock().expect("sync code lock").clone();
                handle(&app, &expected, req);
            }
        });
    }
    // Discovery is a convenience: if the UDP port is taken, the phone can
    // still connect by typing the address.
    if let Ok(udp) = UdpSocket::bind(("0.0.0.0", SYNC_PORT)) {
        let stop = stop.clone();
        std::thread::spawn(move || answer_discovery(udp, port, &stop));
    }
    *slot = Some(Running { http, stop, code, port });
    info(port, None)
}

fn answer_discovery(udp: UdpSocket, port: u16, stop: &AtomicBool) {
    let _ = udp.set_read_timeout(Some(Duration::from_millis(500)));
    let reply = json!({ "app": "omnio", "name": device_name(), "port": port }).to_string();
    let mut buf = [0u8; 64];
    while !stop.load(Ordering::SeqCst) {
        if let Ok((n, from)) = udp.recv_from(&mut buf) {
            if &buf[..n] == DISCOVER_MSG {
                let _ = udp.send_to(reply.as_bytes(), from);
            }
        }
    }
}

fn respond_json(req: tiny_http::Request, status: u16, body: &Value) {
    let header = tiny_http::Header::from_bytes("Content-Type", "application/json").expect("static header");
    let _ = req.respond(tiny_http::Response::from_string(body.to_string()).with_status_code(status).with_header(header));
}

/// `games/cover/x.jpg` → a path inside the assets folder, or None when it
/// would step outside it.
fn asset_path(rel: &str) -> Option<PathBuf> {
    let rel = Path::new(rel);
    if rel.as_os_str().is_empty() || !rel.components().all(|c| matches!(c, Component::Normal(_))) {
        return None;
    }
    Some(paths::get().assets_root.join(rel))
}

fn query_param(url: &str, key: &str) -> Option<String> {
    let query = url.split_once('?')?.1;
    query.split('&').find_map(|pair| {
        let (k, v) = pair.split_once('=')?;
        (k == key).then(|| urlencoding::decode(v).ok().map(|s| s.into_owned())).flatten()
    })
}

fn handle(app: &AppHandle, code: &str, mut req: tiny_http::Request) {
    let given = req.headers().iter().find(|h| h.field.equiv(CODE_HEADER)).map(|h| h.value.as_str().to_string());
    if given.as_deref() != Some(code) {
        std::thread::sleep(Duration::from_secs(1));
        return respond_json(req, 401, &json!({ "error": "wrong-code" }));
    }
    let url = req.url().to_string();
    let path = url.split('?').next().unwrap_or("").to_string();
    let state = app.state::<AppState>();
    match (req.method(), path.as_str()) {
        (tiny_http::Method::Get, "/hello") => {
            let version = app.package_info().version.to_string();
            respond_json(req, 200, &json!({ "app": "omnio", "version": version, "name": device_name() }))
        }
        (tiny_http::Method::Get, "/library") => {
            match tauri::async_runtime::block_on(read_split_data(&state)) {
                Ok(data) => respond_json(req, 200, &Value::Object(data.unwrap_or_default())),
                Err(e) => respond_json(req, 500, &json!({ "error": e.to_string() })),
            }
        }
        (tiny_http::Method::Put, "/library") => {
            let mut body = String::new();
            if req.as_reader().read_to_string(&mut body).is_err() {
                return respond_json(req, 400, &json!({ "error": "unreadable body" }));
            }
            let Ok(Value::Object(payload)) = serde_json::from_str::<Value>(&body) else {
                return respond_json(req, 400, &json!({ "error": "not a library" }));
            };
            match tauri::async_runtime::block_on(write_split_data(&state, &payload)) {
                Ok(_) => {
                    // The open window reloads so it shows the merged library.
                    let _ = app.emit("sync:applied", ());
                    respond_json(req, 200, &json!({ "ok": true }))
                }
                Err(e) => respond_json(req, 500, &json!({ "error": e.to_string() })),
            }
        }
        (tiny_http::Method::Get, "/assets") => {
            respond_json(req, 200, &serde_json::to_value(list_assets()).unwrap_or_default())
        }
        (tiny_http::Method::Get, "/asset") => {
            let Some(rel) = query_param(&url, "path") else {
                return respond_json(req, 400, &json!({ "error": "bad path" }));
            };
            // A file moved since the other side listed it is served from where it went.
            let moved = tauri::async_runtime::block_on(crate::asset_layout::moved_to(&rel));
            let Some(file) = asset_path(moved.as_deref().unwrap_or(&rel)) else {
                return respond_json(req, 400, &json!({ "error": "bad path" }));
            };
            match std::fs::read(&file) {
                Ok(bytes) => { let _ = req.respond(tiny_http::Response::from_data(bytes)); }
                Err(_) => respond_json(req, 404, &json!({ "error": "missing" })),
            }
        }
        (tiny_http::Method::Put, "/asset") => {
            let Some(file) = query_param(&url, "path").and_then(|p| asset_path(&p)) else {
                return respond_json(req, 400, &json!({ "error": "bad path" }));
            };
            let mut bytes = Vec::new();
            if req.as_reader().read_to_end(&mut bytes).is_err() {
                return respond_json(req, 400, &json!({ "error": "unreadable body" }));
            }
            let rel = query_param(&url, "path").unwrap_or_default();
            if !file.exists() && has_copy(&list_assets(), &rel, bytes.len() as u64) {
                return respond_json(req, 200, &json!({ "ok": true, "skipped": true }));
            }
            let written = file.parent().map_or(Ok(()), std::fs::create_dir_all).and_then(|_| std::fs::write(&file, bytes));
            match written {
                Ok(()) => respond_json(req, 200, &json!({ "ok": true })),
                Err(e) => respond_json(req, 500, &json!({ "error": e.to_string() })),
            }
        }
        _ => respond_json(req, 404, &json!({ "error": "unknown route" })),
    }
}

#[derive(Serialize, Deserialize)]
struct AssetEntry {
    path: String,
    size: u64,
}

/// Whether `list` already holds this file under another path: same name
/// (ignoring case) and same size. Each device files images in folders
/// named in its own language and layout, so the same cover can sit at two
/// paths; copying it across would leave a stray duplicate behind.
fn has_copy(list: &[AssetEntry], path: &str, size: u64) -> bool {
    let name = |p: &str| p.rsplit('/').next().unwrap_or(p).to_lowercase();
    let wanted = name(path);
    list.iter().any(|e| e.size == size && name(&e.path) == wanted)
}

/// Every image file in the assets folder, as `/`-separated relative paths.
fn list_assets() -> Vec<AssetEntry> {
    fn walk(root: &Path, dir: &Path, out: &mut Vec<AssetEntry>) {
        let Ok(entries) = std::fs::read_dir(dir) else { return };
        for e in entries.flatten() {
            let p = e.path();
            if e.file_name().to_string_lossy().starts_with('.') {
                continue;
            }
            let Ok(meta) = e.metadata() else { continue };
            if meta.is_dir() {
                walk(root, &p, out);
            } else if let Ok(rel) = p.strip_prefix(root) {
                let path = rel.components().map(|c| c.as_os_str().to_string_lossy()).collect::<Vec<_>>().join("/");
                out.push(AssetEntry { path, size: meta.len() });
            }
        }
    }
    let root = &paths::get().assets_root;
    let mut out = Vec::new();
    walk(root, root, &mut out);
    out
}

// -- Phone side ----------------------------------------------------------

#[derive(Serialize)]
pub struct FoundPc {
    address: String,
    name: String,
}

/// Looks for PCs with sync on, by broadcasting on the local network.
#[tauri::command]
pub async fn sync_discover() -> Vec<FoundPc> {
    tauri::async_runtime::spawn_blocking(|| {
        let mut found: Vec<FoundPc> = Vec::new();
        let Ok(udp) = UdpSocket::bind("0.0.0.0:0") else { return found };
        if udp.set_broadcast(true).is_err() || udp.send_to(DISCOVER_MSG, ("255.255.255.255", SYNC_PORT)).is_err() {
            return found;
        }
        let deadline = Instant::now() + Duration::from_millis(1500);
        let mut buf = [0u8; 512];
        while let Some(left) = deadline.checked_duration_since(Instant::now()) {
            let _ = udp.set_read_timeout(Some(left.max(Duration::from_millis(1))));
            let Ok((n, from)) = udp.recv_from(&mut buf) else { break };
            let Ok(reply) = serde_json::from_slice::<Value>(&buf[..n]) else { continue };
            if reply.get("app").and_then(Value::as_str) != Some("omnio") {
                continue;
            }
            let port = reply.get("port").and_then(Value::as_u64).unwrap_or(SYNC_PORT as u64);
            let address = SocketAddr::new(from.ip(), port as u16).to_string();
            if found.iter().all(|f| f.address != address) {
                let name = reply.get("name").and_then(Value::as_str).unwrap_or("Omnio").to_string();
                found.push(FoundPc { address, name });
            }
        }
        found
    })
    .await
    .unwrap_or_default()
}

/// `192.168.1.5` → `http://192.168.1.5:47823`.
fn base_url(address: &str) -> String {
    let host = address.trim().trim_start_matches("http://").trim_end_matches('/');
    if host.contains(':') { format!("http://{host}") } else { format!("http://{host}:{SYNC_PORT}") }
}

fn lan_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .no_proxy()
        .connect_timeout(Duration::from_secs(5))
        .timeout(Duration::from_secs(300))
        .build()
        .map_err(|e| e.to_string())
}

/// Errors the renderer turns into messages: `wrong-code`, `unreachable`,
/// or the server's own text.
async fn check(res: Result<reqwest::Response, reqwest::Error>) -> Result<reqwest::Response, String> {
    let res = res.map_err(|_| "unreachable".to_string())?;
    if res.status() == reqwest::StatusCode::UNAUTHORIZED {
        return Err("wrong-code".into());
    }
    if !res.status().is_success() {
        let body: Value = res.json().await.unwrap_or_default();
        return Err(body.get("error").and_then(Value::as_str).unwrap_or("request failed").to_string());
    }
    Ok(res)
}

/// One JSON request to the PC: `GET /hello`, `GET /library`, `PUT /library`.
#[tauri::command]
pub async fn sync_remote(address: String, code: String, method: String, path: String, body: Option<Value>) -> Result<Value, String> {
    let client = lan_client()?;
    let url = format!("{}{}", base_url(&address), path);
    let req = match method.as_str() {
        "PUT" => client.put(url).json(&body.unwrap_or(Value::Null)),
        _ => client.get(url),
    };
    let res = check(req.header(CODE_HEADER, code).send().await).await?;
    res.json().await.map_err(|e| e.to_string())
}

#[derive(Serialize, Clone)]
struct Progress {
    done: usize,
    total: usize,
}

#[derive(Serialize)]
pub struct AssetsResult {
    downloaded: usize,
    uploaded: usize,
    failed: usize,
}

/// Copies the image files the PC has and the phone doesn't, and the other
/// way round. Reports progress through `sync:progress`.
#[tauri::command]
pub async fn sync_assets(app: AppHandle, address: String, code: String) -> Result<AssetsResult, String> {
    let client = lan_client()?;
    let base = base_url(&address);
    let remote: Vec<AssetEntry> = check(client.get(format!("{base}/assets")).header(CODE_HEADER, &code).send().await)
        .await?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    let local = tauri::async_runtime::spawn_blocking(list_assets).await.unwrap_or_default();
    let has = |list: &[AssetEntry], p: &str| list.iter().any(|e| e.path == p);
    let download: Vec<String> = remote
        .iter()
        .filter(|e| !has(&local, &e.path) && !has_copy(&local, &e.path, e.size))
        .map(|e| e.path.clone())
        .collect();
    let upload: Vec<String> = local
        .iter()
        .filter(|e| !has(&remote, &e.path) && !has_copy(&remote, &e.path, e.size))
        .map(|e| e.path.clone())
        .collect();

    let total = download.len() + upload.len();
    let mut result = AssetsResult { downloaded: 0, uploaded: 0, failed: 0 };
    let mut done = 0;
    let _ = app.emit("sync:progress", Progress { done, total });
    for rel in download {
        let url = format!("{base}/asset?path={}", urlencoding::encode(&rel));
        let fetched = match check(client.get(url).header(CODE_HEADER, &code).send().await).await {
            Ok(res) => res.bytes().await.ok(),
            Err(_) => None,
        };
        let saved = match (fetched, asset_path(&rel)) {
            (Some(bytes), Some(file)) => {
                if let Some(dir) = file.parent() {
                    let _ = tokio::fs::create_dir_all(dir).await;
                }
                tokio::fs::write(&file, &bytes).await.is_ok()
            }
            _ => false,
        };
        if saved { result.downloaded += 1 } else { result.failed += 1 }
        done += 1;
        let _ = app.emit("sync:progress", Progress { done, total });
    }
    for rel in upload {
        let sent = match asset_path(&rel) {
            Some(file) => match tokio::fs::read(&file).await {
                Ok(bytes) => {
                    let url = format!("{base}/asset?path={}", urlencoding::encode(&rel));
                    check(client.put(url).header(CODE_HEADER, &code).body(bytes).send().await).await.is_ok()
                }
                Err(_) => false,
            },
            None => false,
        };
        if sent { result.uploaded += 1 } else { result.failed += 1 }
        done += 1;
        let _ = app.emit("sync:progress", Progress { done, total });
    }
    Ok(result)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn base_url_adds_scheme_and_default_port() {
        assert_eq!(base_url("192.168.1.5"), "http://192.168.1.5:47823");
        assert_eq!(base_url(" 192.168.1.5:5000/ "), "http://192.168.1.5:5000");
        assert_eq!(base_url("http://10.0.0.2:47823"), "http://10.0.0.2:47823");
    }

    #[test]
    fn query_param_decodes_values() {
        assert_eq!(query_param("/asset?path=games%2Fcover%2FA%20B.jpg", "path").as_deref(), Some("games/cover/A B.jpg"));
        assert_eq!(query_param("/asset", "path"), None);
    }
}
