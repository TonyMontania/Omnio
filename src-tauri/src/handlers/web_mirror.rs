// Offline copies of the gacha pages' web files: gallery pictures and
// clips, animated models (their skeleton, atlas and textures), event art.
// Each file is kept under assets/Gacha/Web/<host>/<path>, the same path it
// has on the web, so a model's atlas still finds its textures next to it.
// Paths that don't map to a plain file name (wiki thumbnails ending in
// "/revision/latest?cb=…") are kept by a hash of their address instead.
// Pages built from the web (a character's gallery) are kept as JSON next
// to them, so they open offline too.
//
// The files are served to the webview by the `omnio-web` protocol, which
// keeps the folder structure in the address (`omnio-web://localhost/Gacha/
// Web/host/a/b.atlas`), so relative names in a model's files resolve.

use std::collections::{HashMap, HashSet};
use std::path::Path;

use futures_util::stream::{self, StreamExt};
use serde_json::Value;
use sha1::{Digest, Sha1};
use tauri::http::{Request, Response, StatusCode};
use tauri::{command, State};
use tokio::fs;

use crate::net::get_http_client;
use crate::state::AppState;
use crate::util::safe_relative;

/// Where offline copies live, inside the assets folder.
pub const MIRROR_DIR: &str = "Gacha/Web";
const SAVED_DIR: &str = "_saved";
const UA: &str = "Omnio (offline copy; https://github.com/TonyMontania/Omnio)";
const PARALLEL: usize = 6;

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn host_ok(host: &str) -> bool {
    host.contains('.') && host.split('.').all(|l| !l.is_empty() && l.chars().all(|c| c.is_ascii_alphanumeric() || c == '-'))
}

/// A path segment that's safe as a folder or file name on every system.
fn segment_ok(s: &str) -> bool {
    !s.is_empty()
        && s.len() <= 120
        && s != "."
        && s != ".."
        && !s.starts_with('.')
        && !s.ends_with('.')
        && !s.ends_with(' ')
        && !s.chars().any(|c| c.is_control() || matches!(c, '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|'))
}

/// The file's extension when it has a short, plain one.
fn extension(name: &str) -> Option<&str> {
    let (_, ext) = name.rsplit_once('.')?;
    (!ext.is_empty() && ext.len() <= 5 && ext.chars().all(|c| c.is_ascii_alphanumeric())).then_some(ext)
}

/// Where a web address is kept, relative to the assets folder.
pub fn mirror_rel(url: &str) -> Option<String> {
    let rest = url.strip_prefix("https://").or_else(|| url.strip_prefix("http://"))?;
    let rest = rest.split('#').next().unwrap_or("");
    let (host_path, query) = match rest.split_once('?') {
        Some((a, q)) => (a, q),
        None => (rest, ""),
    };
    let (host, path) = host_path.split_once('/').unwrap_or((host_path, ""));
    let host = host.to_ascii_lowercase();
    if !host_ok(&host) {
        return None;
    }
    let segs: Vec<String> = path
        .split('/')
        .filter(|s| !s.is_empty())
        .map(|s| urlencoding::decode(s).map(|d| d.into_owned()).unwrap_or_else(|_| s.to_string()))
        .collect();
    let plain = segs.last().is_some_and(|l| extension(l).is_some()) && segs.iter().all(|s| segment_ok(s));
    // A query changes the file (a size, a version) unless it's only a cache-buster.
    let only_buster = query.is_empty() || query.split('&').all(|p| p.starts_with("cb=") || p.starts_with("v="));
    if plain && only_buster {
        return Some(format!("{MIRROR_DIR}/{host}/{}", segs.join("/")));
    }
    let digest = Sha1::digest(rest.as_bytes());
    let ext = segs.last().and_then(|l| extension(l)).unwrap_or("bin").to_ascii_lowercase();
    Some(format!("{MIRROR_DIR}/{host}/_/{}.{ext}", &hex(&digest)[..24]))
}

async fn exists(rel: &str) -> bool {
    match safe_relative(rel) {
        Some(abs) => fs::metadata(&abs).await.map(|m| m.is_file()).unwrap_or(false),
        None => false,
    }
}

async fn fetch_copy(client: &reqwest::Client, url: &str, rel: &str) -> Result<(), String> {
    let abs = safe_relative(rel).ok_or("Not a safe path")?;
    let res = client.get(url).header("User-Agent", UA).send().await.map_err(|e| e.to_string())?;
    if !res.status().is_success() {
        return Err(format!("HTTP {}", res.status().as_u16()));
    }
    let bytes = res.bytes().await.map_err(|e| e.to_string())?;
    if let Some(dir) = abs.parent() {
        fs::create_dir_all(dir).await.map_err(|e| e.to_string())?;
    }
    // Written aside first, so a cut-off download never looks like the file.
    let tmp = abs.with_extension("omnio-part");
    fs::write(&tmp, &bytes).await.map_err(|e| e.to_string())?;
    fs::rename(&tmp, &abs).await.map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        e.to_string()
    })
}

/// The texture files an atlas names, as addresses next to it.
pub fn atlas_pages(atlas_url: &str, atlas: &str) -> Vec<String> {
    let dir = match atlas_url.rfind('/') {
        Some(i) => &atlas_url[..=i],
        None => return Vec::new(),
    };
    let mut out = Vec::new();
    for line in atlas.lines() {
        let name = line.trim();
        let lower = name.to_ascii_lowercase();
        if name.contains(':') || !(lower.ends_with(".png") || lower.ends_with(".jpg") || lower.ends_with(".jpeg") || lower.ends_with(".webp")) {
            continue;
        }
        let encoded: Vec<String> = name.split('/').map(|s| urlencoding::encode(s).into_owned()).collect();
        let url = format!("{dir}{}", encoded.join("/"));
        if !out.contains(&url) {
            out.push(url);
        }
    }
    out
}

/// Kept copies of these addresses, by address: with `download`, the
/// missing ones are fetched first. An atlas brings its textures along.
/// Addresses that couldn't be kept are left out.
#[command]
pub async fn gacha_mirror(urls: Vec<String>, download: bool, state: State<'_, AppState>) -> Result<HashMap<String, String>, ()> {
    let client = get_http_client(&state);
    let mut out: HashMap<String, String> = HashMap::new();
    let mut queue: Vec<String> = urls;
    let mut seen: HashSet<String> = HashSet::new();
    // Rounds: the atlases fetched in one round add their textures to the next.
    for _ in 0..3 {
        let mut missing: Vec<(String, String)> = Vec::new();
        let mut atlases: Vec<(String, String)> = Vec::new();
        for url in queue.drain(..) {
            if !seen.insert(url.clone()) {
                continue;
            }
            let Some(rel) = mirror_rel(&url) else { continue };
            if exists(&rel).await {
                if url.to_ascii_lowercase().split('?').next().unwrap_or("").ends_with(".atlas") {
                    atlases.push((url.clone(), rel.clone()));
                }
                out.insert(url, rel);
            } else if download {
                missing.push((url, rel));
            }
        }
        let fetched: Vec<(String, String, bool)> = stream::iter(missing)
            .map(|(url, rel)| {
                let client = client.clone();
                async move {
                    let ok = fetch_copy(&client, &url, &rel).await.is_ok();
                    (url, rel, ok)
                }
            })
            .buffer_unordered(PARALLEL)
            .collect()
            .await;
        for (url, rel, ok) in fetched {
            if !ok {
                continue;
            }
            if url.to_ascii_lowercase().split('?').next().unwrap_or("").ends_with(".atlas") {
                atlases.push((url.clone(), rel.clone()));
            }
            out.insert(url, rel);
        }
        for (url, rel) in atlases {
            let Some(abs) = safe_relative(&rel) else { continue };
            if let Ok(text) = fs::read_to_string(&abs).await {
                queue.extend(atlas_pages(&url, &text));
            }
        }
        if queue.is_empty() {
            break;
        }
    }
    Ok(out)
}

fn saved_rel(key: &str) -> String {
    let clean: String = key.chars().map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' }).take(80).collect();
    let digest = Sha1::digest(key.as_bytes());
    format!("{MIRROR_DIR}/{SAVED_DIR}/{clean}-{}.json", &hex(&digest)[..10])
}

/// Keeps a page built from the web (a gallery) to open offline.
#[command]
pub async fn gacha_offline_save(key: String, data: Value) -> Result<bool, ()> {
    let Some(abs) = safe_relative(&saved_rel(&key)) else { return Ok(false) };
    if let Some(dir) = abs.parent() {
        if fs::create_dir_all(dir).await.is_err() {
            return Ok(false);
        }
    }
    let Ok(text) = serde_json::to_vec(&data) else { return Ok(false) };
    Ok(fs::write(&abs, text).await.is_ok())
}

/// A page kept with `gacha_offline_save`, if there is one.
#[command]
pub async fn gacha_offline_load(key: String) -> Result<Option<Value>, ()> {
    let Some(abs) = safe_relative(&saved_rel(&key)) else { return Ok(None) };
    match fs::read(&abs).await {
        Ok(bytes) => Ok(serde_json::from_slice(&bytes).ok()),
        Err(_) => Ok(None),
    }
}

/// The kind of file by its first bytes, for copies kept without an extension.
fn sniff(bytes: &[u8]) -> Option<&'static str> {
    if bytes.starts_with(&[0x89, b'P', b'N', b'G']) {
        Some("image/png")
    } else if bytes.starts_with(&[0xFF, 0xD8, 0xFF]) {
        Some("image/jpeg")
    } else if bytes.starts_with(b"GIF8") {
        Some("image/gif")
    } else if bytes.len() >= 12 && &bytes[..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some("image/webp")
    } else if bytes.len() >= 12 && &bytes[4..8] == b"ftyp" {
        Some("video/mp4")
    } else if bytes.starts_with(&[0x1A, 0x45, 0xDF, 0xA3]) {
        Some("video/webm")
    } else {
        None
    }
}

fn respond(status: StatusCode, mime: &str, body: Vec<u8>) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .header("Content-Type", mime)
        .header("Access-Control-Allow-Origin", "*")
        .header("Cache-Control", "public, max-age=604800")
        .body(body)
        .unwrap_or_else(|_| Response::builder().status(StatusCode::INTERNAL_SERVER_ERROR).body(Vec::new()).expect("response"))
}

/// Serves a kept copy: `omnio-web://localhost/Gacha/Web/<host>/<path>`.
pub fn handle(req: Request<Vec<u8>>) -> Response<Vec<u8>> {
    let path = req.uri().path().trim_start_matches('/');
    let rel = urlencoding::decode(path).map(|d| d.into_owned()).unwrap_or_else(|_| path.to_string());
    if !rel.starts_with(&format!("{MIRROR_DIR}/")) {
        return respond(StatusCode::FORBIDDEN, "text/plain", Vec::new());
    }
    let Some(abs) = safe_relative(&rel) else {
        return respond(StatusCode::FORBIDDEN, "text/plain", Vec::new());
    };
    match std::fs::read(&abs) {
        Ok(bytes) => {
            let by_name = mime_guess::from_path(Path::new(&abs)).first().map(|m| m.to_string());
            let mime = match (by_name, sniff(&bytes)) {
                (_, Some(s)) if abs.extension().is_some_and(|e| e == "bin") => s.to_string(),
                (Some(m), _) => m,
                (None, Some(s)) => s.to_string(),
                (None, None) => "application/octet-stream".to_string(),
            };
            respond(StatusCode::OK, &mime, bytes)
        }
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => respond(StatusCode::NOT_FOUND, "text/plain", Vec::new()),
        Err(_) => respond(StatusCode::INTERNAL_SERVER_ERROR, "text/plain", Vec::new()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plain_files_keep_their_path() {
        assert_eq!(
            mirror_rel("https://cdn.jsdelivr.net/gh/o/r@master/skins/af_ch0003/af%20ch.atlas").as_deref(),
            Some("Gacha/Web/cdn.jsdelivr.net/gh/o/r@master/skins/af_ch0003/af ch.atlas"),
        );
        assert_eq!(
            mirror_rel("https://static.wikia.nocookie.net/x/images/a/ab/Hu_Tao.png?cb=2021").as_deref(),
            Some("Gacha/Web/static.wikia.nocookie.net/x/images/a/ab/Hu_Tao.png"),
        );
    }

    #[test]
    fn other_addresses_are_kept_by_a_hash() {
        let a = mirror_rel("https://static.wikia.nocookie.net/x/images/a/ab/Hu_Tao.png/revision/latest?cb=1").unwrap();
        let b = mirror_rel("https://static.wikia.nocookie.net/x/images/a/ab/Hu_Tao.png/revision/latest/scale-to-width-down/250?cb=1").unwrap();
        assert!(a.starts_with("Gacha/Web/static.wikia.nocookie.net/_/") && a.ends_with(".bin"));
        assert_ne!(a, b);
        assert!(mirror_rel("https://x.org/a/../../b.png").unwrap().contains("/_/"));
        assert!(mirror_rel("file:///c/x.png").is_none());
        assert!(mirror_rel("https://localhost/x.png").is_none());
    }

    #[test]
    fn an_atlas_names_its_textures() {
        let atlas = "\nchar.png\nsize: 2048,2048\nformat: RGBA8888\nbody\n  rotate: false\n\nchar#2.png\nsize: 512,512\n";
        assert_eq!(
            atlas_pages("https://cdn.x.net/m/char.atlas", atlas),
            vec!["https://cdn.x.net/m/char.png".to_string(), "https://cdn.x.net/m/char%232.png".to_string()],
        );
    }

    #[test]
    fn sniffs_pictures_kept_without_an_extension() {
        assert_eq!(sniff(&[0x89, b'P', b'N', b'G', 0, 0]), Some("image/png"));
        assert_eq!(sniff(b"RIFF\0\0\0\0WEBPVP8 "), Some("image/webp"));
        assert_eq!(sniff(b"hello"), None);
    }
}
