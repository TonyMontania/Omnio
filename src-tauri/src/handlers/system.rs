use crate::net;
use crate::paths;
use crate::state::AppState;
use crate::util::{copy_dir_recursive, sanitize_asset_name};

use serde::Serialize;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, State};
use tauri_plugin_dialog::{DialogExt, FilePath};
use tokio::sync::oneshot;

#[derive(Serialize)]
#[serde(untagged)]
pub enum SimpleResult {
    Ok { ok: bool },
    Err { ok: bool, error: String },
}

impl SimpleResult {
    fn ok() -> Self {
        Self::Ok { ok: true }
    }
    fn err(msg: impl Into<String>) -> Self {
        Self::Err {
            ok: false,
            error: msg.into(),
        }
    }
}

#[derive(Serialize)]
#[serde(untagged)]
pub enum PathResult {
    Ok { ok: bool, path: String },
    Canceled { ok: bool, canceled: bool },
    Err { ok: bool, error: String },
}

#[derive(Serialize)]
#[serde(untagged)]
pub enum CsvResult {
    Ok { ok: bool, path: String, count: usize },
    Err { ok: bool, error: String },
}

#[tauri::command]
pub fn proxy_apply(url: Option<String>, state: State<'_, AppState>) -> SimpleResult {
    match net::apply_proxy_setting(&state, url.as_deref()) {
        Ok(()) => SimpleResult::ok(),
        Err(e) => SimpleResult::err(e),
    }
}

#[tauri::command]
pub async fn cache_clear_searches(state: State<'_, AppState>) -> Result<SimpleResult, ()> {
    net::clear_search_cache(&state).await;
    Ok(SimpleResult::ok())
}

#[tauri::command]
pub async fn item_export_json(
    app: AppHandle,
    item: serde_json::Value,
    suggested_name: String,
) -> PathResult {
    let safe = {
        let s = sanitize_asset_name(&suggested_name);
        if s.is_empty() {
            "item".to_string()
        } else {
            s
        }
    };
    let default_name = format!("{safe}.json");

    let (tx, rx) = oneshot::channel::<Option<FilePath>>();
    app.dialog()
        .file()
        .set_title("Export item as JSON")
        .set_file_name(&default_name)
        .add_filter("JSON", &["json"])
        .save_file(move |picked| {
            let _ = tx.send(picked);
        });

    let picked = match rx.await {
        Ok(v) => v,
        Err(_) => return PathResult::Err { ok: false, error: "dialog dropped".into() },
    };
    let Some(file_path) = picked else {
        return PathResult::Canceled { ok: false, canceled: true };
    };
    let Some(target) = file_path_to_pathbuf(&file_path) else {
        return PathResult::Err { ok: false, error: "unsupported destination path".into() };
    };

    let body = match serde_json::to_string_pretty(&item) {
        Ok(s) => s,
        Err(e) => return PathResult::Err { ok: false, error: format!("serialize: {e}") },
    };
    if let Err(e) = tokio::fs::write(&target, body).await {
        return PathResult::Err { ok: false, error: e.to_string() };
    }
    PathResult::Ok { ok: true, path: target.display().to_string() }
}

#[tauri::command]
pub async fn library_save_text_to(
    target_path: String,
    body: String,
    overwrite: bool,
) -> PathResult {
    let target = std::path::PathBuf::from(&target_path);
    if let Some(parent) = target.parent() {
        if !parent.as_os_str().is_empty() {
            if let Err(e) = tokio::fs::create_dir_all(parent).await {
                return PathResult::Err { ok: false, error: format!("mkdir parent: {e}") };
            }
        }
    }
    if !overwrite {
        if let Ok(true) = tokio::fs::try_exists(&target).await {
            return PathResult::Err { ok: false, error: "exists".into() };
        }
    }
    if let Err(e) = tokio::fs::write(&target, body.as_bytes()).await {
        return PathResult::Err { ok: false, error: e.to_string() };
    }
    PathResult::Ok { ok: true, path: target.display().to_string() }
}

#[derive(serde::Serialize)]
pub struct DirEntryOut {
    pub name: String,
    pub is_dir: bool,
    pub size: u64,
}

#[derive(serde::Serialize)]
#[serde(untagged)]
pub enum ListDirResult {
    Ok { ok: bool, entries: Vec<DirEntryOut> },
    Err { ok: bool, error: String },
}

#[tauri::command]
pub async fn fs_list_dir(path: String, include_hidden: bool) -> ListDirResult {
    let target = std::path::PathBuf::from(&path);
    let mut rd = match tokio::fs::read_dir(&target).await {
        Ok(v) => v,
        Err(e) => return ListDirResult::Err { ok: false, error: e.to_string() },
    };
    let mut entries: Vec<DirEntryOut> = Vec::new();
    loop {
        let next = match rd.next_entry().await {
            Ok(v) => v,
            Err(_) => break,
        };
        let Some(entry) = next else { break; };
        let name = entry.file_name().to_string_lossy().to_string();
        if !include_hidden && name.starts_with('.') {
            continue;
        }
        let meta = match entry.metadata().await {
            Ok(m) => m,
            Err(_) => continue,
        };
        #[cfg(target_os = "windows")]
        {
            use std::os::windows::fs::MetadataExt;
            const FILE_ATTRIBUTE_HIDDEN: u32 = 0x00000002;
            if !include_hidden && (meta.file_attributes() & FILE_ATTRIBUTE_HIDDEN) != 0 {
                continue;
            }
        }
        let is_dir = meta.is_dir();
        entries.push(DirEntryOut {
            name,
            is_dir,
            size: if is_dir { 0 } else { meta.len() },
        });
    }
    entries.sort_by(|a, b| {
        match (a.is_dir, b.is_dir) {
            (true, false) => std::cmp::Ordering::Less,
            (false, true) => std::cmp::Ordering::Greater,
            _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
        }
    });
    ListDirResult::Ok { ok: true, entries }
}

#[derive(serde::Serialize)]
#[serde(untagged)]
pub enum ReadTextResult {
    Ok { ok: bool, text: String },
    Err { ok: bool, error: String },
}

#[tauri::command]
pub async fn fs_read_text_file(path: String) -> ReadTextResult {
    match tokio::fs::read_to_string(&path).await {
        Ok(text) => ReadTextResult::Ok { ok: true, text },
        Err(e) => ReadTextResult::Err { ok: false, error: e.to_string() },
    }
}

#[tauri::command]
pub async fn fs_mkdir(path: String) -> SimpleResult {
    let target = std::path::PathBuf::from(&path);
    match tokio::fs::create_dir_all(&target).await {
        Ok(()) => SimpleResult::ok(),
        Err(e) => SimpleResult::err(e.to_string()),
    }
}

#[derive(serde::Serialize)]
pub struct CommonLocation {
    pub name: String,
    pub path: String,
}

#[tauri::command]
pub async fn fs_common_locations() -> Vec<CommonLocation> {
    let mut out: Vec<CommonLocation> = Vec::new();
    let push = |out: &mut Vec<CommonLocation>, name: &str, p: Option<std::path::PathBuf>| {
        if let Some(p) = p {
            if p.exists() {
                out.push(CommonLocation {
                    name: name.to_string(),
                    path: p.display().to_string(),
                });
            }
        }
    };
    push(&mut out, "Home", dirs::home_dir());
    push(&mut out, "Desktop", dirs::desktop_dir());
    push(&mut out, "Documents", dirs::document_dir());
    push(&mut out, "Downloads", dirs::download_dir());
    push(&mut out, "Pictures", dirs::picture_dir());
    push(&mut out, "Music", dirs::audio_dir());
    push(&mut out, "Videos", dirs::video_dir());
    #[cfg(target_os = "windows")]
    {
        for letter in b'A'..=b'Z' {
            let root = format!("{}:\\", letter as char);
            let path = std::path::PathBuf::from(&root);
            if path.exists() {
                out.push(CommonLocation { name: format!("{}:", letter as char), path: root });
            }
        }
    }
    out
}

#[derive(serde::Serialize)]
pub struct PathInfoOut {
    pub exists: bool,
    pub is_dir: bool,
    pub canonical: String,
    pub parent: Option<String>,
}

#[tauri::command]
pub async fn fs_path_info(path: String) -> PathInfoOut {
    let raw = std::path::PathBuf::from(&path);
    let expanded = if path.starts_with('~') {
        if let Some(home) = dirs::home_dir() {
            let rest = path.trim_start_matches('~').trim_start_matches(['/', '\\']);
            home.join(rest)
        } else {
            raw.clone()
        }
    } else {
        raw.clone()
    };
    let canonical = tokio::fs::canonicalize(&expanded).await.ok().unwrap_or(expanded.clone());
    let exists = canonical.exists();
    let is_dir = canonical.is_dir();
    let parent = canonical.parent().map(|p| p.display().to_string());
    PathInfoOut {
        exists,
        is_dir,
        canonical: canonical.display().to_string(),
        parent,
    }
}

#[tauri::command]
pub async fn dialog_pick_directory(app: AppHandle, title: Option<String>) -> Option<String> {
    #[cfg(mobile)]
    {
        let _ = (app, title);
        None
    }
    #[cfg(desktop)]
    {
        let (tx, rx) = oneshot::channel::<Option<FilePath>>();
        let dialog_title = title.unwrap_or_else(|| "Choose a folder".to_string());
        app.dialog()
            .file()
            .set_title(&dialog_title)
            .pick_folder(move |picked| {
                let _ = tx.send(picked);
            });
        let picked = rx.await.ok().flatten()?;
        file_path_to_pathbuf(&picked).map(|p| p.display().to_string())
    }
}

#[tauri::command]
pub async fn dialog_pick_files(app: AppHandle, title: Option<String>) -> Vec<String> {
    #[cfg(mobile)]
    {
        let _ = (app, title);
        Vec::new()
    }
    #[cfg(desktop)]
    {
        let (tx, rx) = oneshot::channel::<Option<Vec<FilePath>>>();
        let dialog_title = title.unwrap_or_else(|| "Choose files".to_string());
        app.dialog().file().set_title(&dialog_title).pick_files(move |picked| {
            let _ = tx.send(picked);
        });
        rx.await.ok().flatten().unwrap_or_default().iter()
            .filter_map(file_path_to_pathbuf)
            .map(|p| p.display().to_string())
            .collect()
    }
}

#[tauri::command]
pub async fn export_site(target_dir: String, html_content: String, feed: Option<String>) -> PathResult {
    let target = PathBuf::from(&target_dir);
    if let Err(e) = tokio::fs::create_dir_all(&target).await {
        return PathResult::Err { ok: false, error: e.to_string() };
    }
    if let Err(e) =
        tokio::fs::write(target.join("index.html"), &html_content).await
    {
        return PathResult::Err { ok: false, error: e.to_string() };
    }
    if let Some(feed) = feed {
        if let Err(e) = tokio::fs::write(target.join("feed.xml"), feed).await {
            return PathResult::Err { ok: false, error: e.to_string() };
        }
    }

    let src_assets = &paths::get().assets_root;
    if src_assets.is_dir() {
        let dst_assets = target.join("assets");
        let _ = copy_dir_recursive(src_assets, &dst_assets).await;
    }

    PathResult::Ok { ok: true, path: target.display().to_string() }
}

#[tauri::command]
pub async fn export_csv(
    target_dir: String,
    files: std::collections::HashMap<String, String>,
) -> CsvResult {
    if target_dir.is_empty() {
        return CsvResult::Err { ok: false, error: "No folder chosen".into() };
    }
    let target = PathBuf::from(&target_dir);
    if let Err(e) = tokio::fs::create_dir_all(&target).await {
        return CsvResult::Err { ok: false, error: e.to_string() };
    }
    let mut written = 0usize;
    for (name, content) in files.into_iter() {
        let Some(basename) = Path::new(&name).file_name().and_then(|s| s.to_str()) else {
            continue;
        };
        if !basename.ends_with(".csv") {
            continue;
        }
        if let Err(e) = tokio::fs::write(target.join(basename), &content).await {
            return CsvResult::Err { ok: false, error: e.to_string() };
        }
        written += 1;
    }
    CsvResult::Ok { ok: true, path: target.display().to_string(), count: written }
}

#[tauri::command]
pub async fn export_vault(
    target_dir: String,
    files: std::collections::HashMap<String, String>,
) -> CsvResult {
    if target_dir.is_empty() {
        return CsvResult::Err { ok: false, error: "No folder chosen".into() };
    }
    let target = PathBuf::from(&target_dir);
    let mut written = 0usize;
    for (name, content) in files.into_iter() {
        let rel = Path::new(&name);
        let parts: Vec<_> = rel.components().collect();
        let all_plain = parts.iter().all(|c| matches!(c, std::path::Component::Normal(_)));
        if !all_plain || parts.is_empty() || parts.len() > 2 || !name.ends_with(".md") {
            continue;
        }
        let dest = target.join(rel);
        if let Some(parent) = dest.parent() {
            if let Err(e) = tokio::fs::create_dir_all(parent).await {
                return CsvResult::Err { ok: false, error: e.to_string() };
            }
        }
        if let Err(e) = tokio::fs::write(&dest, &content).await {
            return CsvResult::Err { ok: false, error: e.to_string() };
        }
        written += 1;
    }
    let src_assets = &paths::get().assets_root;
    if src_assets.is_dir() {
        let _ = copy_dir_recursive(src_assets, &target.join("assets")).await;
    }
    CsvResult::Ok { ok: true, path: target.display().to_string(), count: written }
}

const MAX_SCAN_DEPTH: usize = 5;
const AUDIO_EXTS: &[&str] = &[
    "mp3", "flac", "m4a", "m4b", "mp4", "aac", "alac",
    "ogg", "oga", "opus", "wav", "wma", "aiff", "aif",
    "ape", "wv", "dsf", "dff",
];
const COVER_STEMS: &[&str] = &[
    "cover", "folder", "front", "album", "artwork", "art",
    "cd", "case", "insert", "booklet",
];
const COVER_EXTS: &[&str] = &["jpg", "jpeg", "png", "webp", "gif", "bmp"];
const NON_AUDIO_SIDE_FOLDERS: &[&str] = &[
    "artwork", "scans", "covers", "art", "booklet", "log", "logs",
    "cue", "cuesheets", "info", "images", "extras", "bonus",
    ".unwanted",
];
const DISC_PREFIXES: &[&str] = &[
    "cd", "disc", "disk", "disco", "volume", "vol", "vol.", "part",
];

#[derive(serde::Serialize)]
pub struct MusicAlbumOut {
    pub artist: String,
    pub album: String,
    pub year: Option<String>,
    pub track_count: usize,
    pub folder_path: String,
    pub cover_path: Option<String>,
}

#[derive(serde::Serialize)]
#[serde(untagged)]
pub enum MusicScanResult {
    Ok { ok: bool, albums: Vec<MusicAlbumOut> },
    Err { ok: bool, error: String },
}

fn is_audio_file(name: &str) -> bool {
    if let Some(dot) = name.rfind('.') {
        let ext = name[dot + 1..].to_ascii_lowercase();
        return AUDIO_EXTS.iter().any(|e| *e == ext);
    }
    false
}

fn detect_cover(entries: &[(String, bool)]) -> Option<String> {
    for (name, is_dir) in entries {
        if *is_dir { continue; }
        let lower = name.to_ascii_lowercase();
        let dot = match lower.rfind('.') { Some(i) => i, None => continue };
        let stem = &lower[..dot];
        let ext = &lower[dot + 1..];
        if !COVER_EXTS.iter().any(|e| *e == ext) { continue; }
        if COVER_STEMS.iter().any(|s| stem == *s || stem.starts_with(*s)) {
            return Some(name.clone());
        }
    }
    for (name, is_dir) in entries {
        if *is_dir { continue; }
        let lower = name.to_ascii_lowercase();
        let dot = match lower.rfind('.') { Some(i) => i, None => continue };
        let ext = &lower[dot + 1..];
        if COVER_EXTS.iter().any(|e| *e == ext) { return Some(name.clone()); }
    }
    None
}

fn normalize_folder_name(name: &str) -> String {
    let s = name.replace('_', " ");
    let mut out = String::with_capacity(s.len());
    let mut prev_space = false;
    for c in s.chars() {
        if c.is_whitespace() {
            if !prev_space { out.push(' '); prev_space = true; }
        } else {
            out.push(c);
            prev_space = false;
        }
    }
    out.trim().to_string()
}

fn find_year_range(s: &str) -> Option<(String, usize, usize)> {
    let bytes = s.as_bytes();
    let n = bytes.len();
    let mut i = 0;
    while i + 4 <= n {
        if bytes[i..i + 4].iter().all(|b| b.is_ascii_digit()) {
            let year: u32 = std::str::from_utf8(&bytes[i..i + 4]).ok()?.parse().ok()?;
            let prev_ok = i == 0 || !bytes[i - 1].is_ascii_digit();
            let next_ok = i + 4 == n || !bytes[i + 4].is_ascii_digit();
            if prev_ok && next_ok && (1900..=2099).contains(&year) {
                let start = i;
                let mut end = i + 4;
                let mut s2 = start;
                while s2 > 0 && matches!(bytes[s2 - 1], b'(' | b'[' | b'{' | b' ') { s2 -= 1; }
                while end < n && matches!(bytes[end], b')' | b']' | b'}' | b' ' | b'-' | b'.' | b',') { end += 1; }
                if s2 > 0 && bytes[s2 - 1] == b' ' { }
                return Some((year.to_string(), s2, end));
            }
            i += 4;
        } else {
            i += 1;
        }
    }
    None
}

fn strip_year(s: &str, start: usize, end: usize) -> String {
    let mut left = s[..start].trim_end().to_string();
    let right = s[end..].trim_start().to_string();
    while left.ends_with(|c: char| c == '-' || c == '.' || c == ',' || c == '·') {
        left.pop();
        left = left.trim_end().to_string();
    }
    let combined = if left.is_empty() {
        right
    } else if right.is_empty() {
        left
    } else {
        format!("{left} {right}")
    };
    combined.trim().to_string()
}

fn split_artist_album(name: &str) -> Option<(String, String)> {
    for sep in &[" - ", " – ", " — ", " -- ", " · ", " :: ", " | "] {
        if let Some(idx) = name.find(*sep) {
            let a = name[..idx].trim().to_string();
            let b = name[idx + sep.len()..].trim().to_string();
            if !a.is_empty() && !b.is_empty() {
                return Some((a, b));
            }
        }
    }
    None
}

fn parse_flat_folder(name: &str) -> Option<(String, String, Option<String>)> {
    let normalized = normalize_folder_name(name);
    let (artist, rest) = split_artist_album(&normalized)?;
    if artist.len() == 4 && artist.chars().all(|c| c.is_ascii_digit()) {
        return None;
    }
    let (album, year) = extract_year(&rest);
    Some((artist, album, year))
}

fn split_year_prefix(name: &str) -> Option<(String, String)> {
    let normalized = normalize_folder_name(name);
    let bytes = normalized.as_bytes();
    if bytes.len() < 5 { return None; }
    if bytes[..4].iter().all(|b| b.is_ascii_digit()) {
        let tail = &normalized[4..];
        for sep in &[" - ", " – ", " — ", " -- ", ". ", " · ", " ", "_", "-"] {
            if let Some(stripped) = tail.strip_prefix(*sep) {
                let album = stripped.trim().to_string();
                if !album.is_empty() {
                    return Some((normalized[..4].to_string(), album));
                }
            }
        }
    }
    for (open, close) in &[('[', ']'), ('(', ')'), ('{', '}')] {
        if bytes[0] as char == *open && bytes.len() >= 6 {
            let close_idx = normalized.find(*close)?;
            let inner = &normalized[1..close_idx];
            if inner.len() == 4 && inner.chars().all(|c| c.is_ascii_digit()) {
                let tail = normalized[close_idx + 1..].trim_start_matches(|c: char| c == ' ' || c == '-' || c == '.' || c == '_');
                if !tail.is_empty() {
                    return Some((inner.to_string(), tail.to_string()));
                }
            }
        }
    }
    None
}

fn extract_year(s: &str) -> (String, Option<String>) {
    match find_year_range(s) {
        Some((y, start, end)) => (strip_year(s, start, end), Some(y)),
        None => (s.trim().to_string(), None),
    }
}

fn is_disc_folder(name: &str) -> bool {
    let lower = name.trim().to_ascii_lowercase();
    for prefix in DISC_PREFIXES {
        if lower.starts_with(prefix) {
            let rest = lower[prefix.len()..].trim_start_matches(|c: char| c == ' ' || c == '.' || c == '-' || c == '_');
            if rest.chars().all(|c| c.is_ascii_digit()) && !rest.is_empty() {
                return true;
            }
        }
    }
    false
}

fn should_skip(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    matches!(lower.as_str(),
        ".git" | "$recycle.bin" | "system volume information"
        | "node_modules" | ".ds_store" | "thumbs.db"
    )
}

async fn read_dir_entries(path: &std::path::Path) -> Option<Vec<(String, bool)>> {
    let mut rd = tokio::fs::read_dir(path).await.ok()?;
    let mut out: Vec<(String, bool)> = Vec::new();
    while let Ok(Some(entry)) = rd.next_entry().await {
        let name = entry.file_name().to_string_lossy().to_string();
        if should_skip(&name) { continue; }
        let meta = match entry.metadata().await { Ok(m) => m, Err(_) => continue };
        out.push((name, meta.is_dir()));
    }
    Some(out)
}

async fn scan_directory(
    path: &std::path::Path,
    depth: usize,
    artist_hint: Option<&str>,
    albums: &mut Vec<MusicAlbumOut>,
) {
    if depth > MAX_SCAN_DEPTH { return; }
    let entries = match read_dir_entries(path).await { Some(v) => v, None => return };

    let mut track_count = entries.iter().filter(|(n, is_dir)| !is_dir && is_audio_file(n)).count();
    let mut cover_entries: Vec<(String, bool)> = entries.iter().cloned().collect();

    let disc_children: Vec<String> = entries.iter()
        .filter(|(n, is_dir)| *is_dir && is_disc_folder(n))
        .map(|(n, _)| n.clone())
        .collect();
    for disc in &disc_children {
        let sub = path.join(disc);
        if let Some(disc_entries) = read_dir_entries(&sub).await {
            track_count += disc_entries.iter().filter(|(n, is_dir)| !is_dir && is_audio_file(n)).count();
            for e in &disc_entries {
                cover_entries.push((format!("{}/{}", disc, e.0), e.1));
            }
        }
    }

    if track_count > 0 {
        let folder_name = path.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
        let (artist, album, year) = derive_artist_album(&folder_name, artist_hint);
        let top_cover = detect_cover(&entries);
        let disc_cover = if top_cover.is_none() {
            cover_entries.iter()
                .find(|(name, is_dir)| !is_dir && {
                    let lower = name.to_ascii_lowercase();
                    let dot = lower.rfind('.');
                    dot.map(|i| COVER_EXTS.iter().any(|e| *e == &lower[i + 1..])).unwrap_or(false)
                })
                .map(|(name, _)| name.clone())
        } else { None };
        let cover_name = top_cover.or(disc_cover);
        let cover_path = cover_name.map(|n| path.join(&n).to_string_lossy().to_string());
        albums.push(MusicAlbumOut {
            artist,
            album,
            year,
            track_count,
            folder_path: path.to_string_lossy().to_string(),
            cover_path,
        });
        return;
    }

    let self_name = path.file_name().map(|n| n.to_string_lossy().to_string());
    let self_lower = self_name.as_deref().map(|s| s.to_ascii_lowercase());
    for (name, is_dir) in entries {
        if !is_dir { continue; }
        let child = path.join(&name);
        let child_lower = name.to_ascii_lowercase();
        if NON_AUDIO_SIDE_FOLDERS.iter().any(|s| *s == child_lower) { continue; }
        let hint_for_child = if is_grouping_folder(&child_lower) {
            artist_hint.or(self_name.as_deref())
        } else {
            self_name.as_deref()
        };
        let _ = &self_lower;
        scan_directory_boxed(
            &child,
            depth + 1,
            hint_for_child,
            albums,
        ).await;
    }
}

fn is_grouping_folder(lower: &str) -> bool {
    matches!(lower,
        "discography" | "albums" | "studio albums" | "studio" | "live albums" | "live"
        | "eps" | "ep" | "singles" | "compilations" | "compilation"
        | "bootlegs" | "demos" | "rarities" | "remixes" | "soundtracks" | "ost"
    )
}

fn derive_artist_album(folder_name: &str, artist_hint: Option<&str>) -> (String, String, Option<String>) {
    if let (Some((y, a)), Some(hint)) = (split_year_prefix(folder_name), artist_hint) {
        let (album, extra) = extract_year(&a);
        return (hint.to_string(), album, Some(extra.unwrap_or(y)));
    }
    if let Some((a, b, y)) = parse_flat_folder(folder_name) {
        return (a, b, y);
    }
    if let Some(a) = artist_hint {
        let (album, year) = extract_year(folder_name);
        return (a.to_string(), album, year);
    }
    let (album, year) = extract_year(folder_name);
    (String::new(), album, year)
}

#[tauri::command]
pub async fn music_scan_folder(root_path: String) -> MusicScanResult {
    let root = std::path::PathBuf::from(&root_path);
    if !root.exists() {
        return MusicScanResult::Err { ok: false, error: format!("Folder not found: {root_path}") };
    }
    let mut albums: Vec<MusicAlbumOut> = Vec::new();
    scan_directory_boxed(&root, 0, None, &mut albums).await;
    albums.sort_by(|a, b| a.artist.to_lowercase().cmp(&b.artist.to_lowercase())
        .then(a.album.to_lowercase().cmp(&b.album.to_lowercase())));
    MusicScanResult::Ok { ok: true, albums }
}

fn scan_directory_boxed<'a>(
    path: &'a std::path::Path,
    depth: usize,
    artist_hint: Option<&'a str>,
    albums: &'a mut Vec<MusicAlbumOut>,
) -> std::pin::Pin<Box<dyn std::future::Future<Output = ()> + Send + 'a>> {
    Box::pin(scan_directory(path, depth, artist_hint, albums))
}

fn file_path_to_pathbuf(fp: &FilePath) -> Option<PathBuf> {
    match fp {
        FilePath::Path(p) => Some(p.clone()),
        _ => None,
    }
}

