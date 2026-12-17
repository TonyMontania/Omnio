use crate::paths;
use crate::state::AppState;
use regex::Regex;
use sha1::{Digest, Sha1};
use std::path::{Path, PathBuf};
use std::sync::LazyLock as Lazy;
use tauri::State;
use tokio::fs;
use uuid::Uuid;

static BAD_CHARS: Lazy<Regex> =
    Lazy::new(|| Regex::new(r#"[<>:"/\\|?*\x00-\x1f]"#).expect("BAD_CHARS regex"));
static COLLAPSE_WS: Lazy<Regex> = Lazy::new(|| Regex::new(r"\s+").expect("COLLAPSE_WS regex"));
static TRAILING: Lazy<Regex> = Lazy::new(|| Regex::new(r"[. ]+$").expect("TRAILING regex"));
static DOS_RESERVED: Lazy<Regex> = Lazy::new(|| {
    Regex::new(r"^(?i:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$").expect("DOS_RESERVED regex")
});

pub fn sanitize_asset_name(raw: &str) -> String {
    if raw.is_empty() {
        return String::new();
    }
    let folded: String = raw
        .chars()
        .map(|c| {
            let cp = c as u32;
            if (0xFF01..=0xFF5E).contains(&cp) {
                char::from_u32(cp - 0xFEE0).unwrap_or(c)
            } else {
                c
            }
        })
        .collect();

    let step1 = BAD_CHARS.replace_all(&folded, " ");
    let step2 = COLLAPSE_WS.replace_all(&step1, " ");
    let step3 = step2.trim().to_string();
    let step4 = TRAILING.replace_all(&step3, "").to_string();
    let prefixed = if DOS_RESERVED.is_match(&step4) {
        format!("_{step4}")
    } else {
        step4
    };
    prefixed.chars().take(80).collect()
}

static FRAGMENT_BAD: Lazy<Regex> =
    Lazy::new(|| Regex::new(r#"[\\/:*?"<>|]+"#).expect("FRAGMENT_BAD regex"));

pub fn safe_asset_fragment(s: &str) -> String {
    let step1 = FRAGMENT_BAD.replace_all(s, "_");
    let step2 = COLLAPSE_WS.replace_all(&step1, " ");
    step2.trim().to_string()
}

pub fn sha1_hex(s: &str) -> String {
    let mut h = Sha1::new();
    h.update(s.as_bytes());
    hex(&h.finalize())
}

fn hex(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        out.push_str(&format!("{:02x}", b));
    }
    out
}

pub async fn file_exists(p: &Path) -> bool {
    fs::metadata(p).await.is_ok()
}

pub fn safe_relative(rel: &str) -> Option<PathBuf> {
    let assets_root = &paths::get().assets_root;
    let stripped = rel.trim_start_matches(|c| c == '/' || c == '\\');
    let joined = assets_root.join(stripped);
    let normalized = normalize_no_follow(&joined);
    let root_abs = normalize_no_follow(assets_root);
    if !normalized.starts_with(&root_abs) {
        return None;
    }
    Some(normalized)
}

fn normalize_no_follow(p: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for c in p.components() {
        use std::path::Component;
        match c {
            Component::CurDir => {}
            Component::ParentDir => {
                out.pop();
            }
            other => out.push(other.as_os_str()),
        }
    }
    out
}

pub async fn write_if_changed(
    state: &State<'_, AppState>,
    filepath: &Path,
    content: &str,
) -> std::io::Result<bool> {
    let hash = sha1_hex(content);
    {
        let cache = state.last_hashes.lock().expect("last_hashes poisoned");
        if cache.get(filepath).map(|v| v == &hash).unwrap_or(false) {
            return Ok(false);
        }
    }
    if let Some(parent) = filepath.parent() {
        fs::create_dir_all(parent).await?;
    }
    fs::write(filepath, content).await?;
    let mut cache = state.last_hashes.lock().expect("last_hashes poisoned");
    cache.insert(filepath.to_path_buf(), hash);
    Ok(true)
}

pub fn ext_from_mime(mime: &str) -> Option<&'static str> {
    match mime {
        "image/png" => Some("png"),
        "image/jpeg" | "image/jpg" => Some("jpg"),
        "image/webp" => Some("webp"),
        "image/gif" => Some("gif"),
        "image/svg+xml" => Some("svg"),
        "image/avif" => Some("avif"),
        "image/bmp" => Some("bmp"),
        _ => None,
    }
}

pub fn ext_from_url_ext(ext: &str) -> Option<&'static str> {
    match ext.to_ascii_lowercase().as_str() {
        "png" => Some("png"),
        "jpg" | "jpeg" => Some("jpg"),
        "webp" => Some("webp"),
        "gif" => Some("gif"),
        "avif" => Some("avif"),
        "bmp" => Some("bmp"),
        "svg" => Some("svg"),
        _ => None,
    }
}

pub async fn build_asset_filename(
    dir: &Path,
    basename: Option<&str>,
    ext: &str,
) -> String {
    let clean = basename.map(|b| sanitize_asset_name(b)).unwrap_or_default();
    if clean.is_empty() {
        return format!("{}.{}", Uuid::new_v4(), ext);
    }
    let primary = format!("{clean}.{ext}");
    if !file_exists(&dir.join(&primary)).await {
        return primary;
    }
    for n in 2..1000 {
        let candidate = format!("{clean} {n}.{ext}");
        if !file_exists(&dir.join(&candidate)).await {
            return candidate;
        }
    }
    let uuid = Uuid::new_v4().simple().to_string();
    format!("{clean} {}.{}", &uuid[..8], ext)
}

pub async fn next_available_asset_name(dir: &Path, original: &str) -> String {
    if !file_exists(&dir.join(original)).await {
        return original.to_string();
    }
    let (stem, ext) = match original.rfind('.') {
        Some(i) if i > 0 => (&original[..i], &original[i..]),
        _ => (original, ""),
    };
    for n in 2..1000 {
        let candidate = format!("{stem} ({n}){ext}");
        if !file_exists(&dir.join(&candidate)).await {
            return candidate;
        }
    }
    let uuid = Uuid::new_v4().simple().to_string();
    format!("{stem}-{}{ext}", &uuid[..8])
}

pub async fn copy_dir_recursive(src: &Path, dst: &Path) -> std::io::Result<()> {
    fs::create_dir_all(dst).await?;
    let mut entries = fs::read_dir(src).await?;
    while let Some(entry) = entries.next_entry().await? {
        let ty = entry.file_type().await?;
        let src_path = entry.path();
        let dst_path = dst.join(entry.file_name());
        if ty.is_dir() {
            Box::pin(copy_dir_recursive(&src_path, &dst_path)).await?;
        } else {
            fs::copy(&src_path, &dst_path).await?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strips_reserved_chars() {
        assert_eq!(sanitize_asset_name("a/b?c*d"), "a b c d");
    }

    #[test]
    fn collapses_and_trims() {
        assert_eq!(sanitize_asset_name("  hi   there  "), "hi there");
    }

    #[test]
    fn escapes_dos_names() {
        assert_eq!(sanitize_asset_name("con"), "_con");
        assert_eq!(sanitize_asset_name("LPT3"), "_LPT3");
    }

    #[test]
    fn clamps_length() {
        let s = "a".repeat(200);
        assert_eq!(sanitize_asset_name(&s).chars().count(), 80);
    }

    #[test]
    fn folds_fullwidth_cjk_punct() {
        assert_eq!(sanitize_asset_name("hi\u{FF01}"), "hi!");
    }

    #[test]
    fn empty_stays_empty() {
        assert_eq!(sanitize_asset_name(""), "");
    }

    #[test]
    fn safe_fragment_keeps_spaces_and_parens() {
        assert_eq!(safe_asset_fragment("Metro 2033 (Redux)"), "Metro 2033 (Redux)");
    }

    #[test]
    fn safe_fragment_replaces_reserved_with_underscore() {
        assert_eq!(safe_asset_fragment("a/b:c"), "a_b_c");
    }

    #[test]
    fn sha1_matches_known_digest() {
        assert_eq!(sha1_hex("abc"), "a9993e364706816aba3e25717850c26c9cd0d89d");
    }
}
