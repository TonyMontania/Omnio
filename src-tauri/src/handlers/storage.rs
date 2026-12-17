use crate::handlers::data::{read_split_data, rename_all_assets, write_split_data, Rewrite};
use crate::paths;
use crate::state::AppState;
use crate::util::copy_dir_recursive;

use serde::Serialize;
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use tauri::{command, State};
use tokio::fs;

#[derive(Serialize)]
#[serde(untagged)]
pub enum CopyResult {
    Ok { ok: bool, path: String, files: usize },
    Err { ok: bool, error: String },
}

#[derive(Serialize)]
#[serde(untagged)]
pub enum CleanOrphanResult {
    Ok {
        ok: bool,
        removed: usize,
        bytes: u64,
        referenced: usize,
        scanned: usize,
    },
    Err { ok: bool, error: String },
}

#[derive(Serialize)]
#[serde(untagged)]
pub enum ImportAssetsResult {
    Ok { ok: bool, copied: usize },
    Err { ok: bool, error: String },
}

#[derive(Serialize)]
pub struct CleanupArtifactsResult {
    pub removed: usize,
    pub bytes: u64,
}

#[derive(Serialize)]
#[serde(untagged)]
pub enum RenameAllResult {
    Ok { ok: bool, renamed: usize, rewrites: Vec<Rewrite> },
    Err { ok: bool, error: String },
}

const SCALAR_ASSET_FIELDS: &[&str] = &[
    "cover", "bannerImage", "bannerImage2", "logoImage", "photo",
    "logo",
    "poster",
];

const ARRAY_ASSET_FIELDS: &[(&str, &str)] = &[
    ("volumeCovers", "cover"),
    ("singleCovers", "cover"),
    ("editions", "cover"),
    ("bundleContents", "cover"),
    ("dlcList", "cover"),
    ("altCovers", "path"),
    ("saveFiles", "path"),
    ("screenshots", "path"),
    ("achievements", "icon"),
];

#[command]
pub async fn storage_root() -> String {
    paths::get().storage_root.display().to_string()
}

#[command]
pub async fn storage_copy_data_to(target_dir: String) -> CopyResult {
    if target_dir.is_empty() {
        return CopyResult::Err { ok: false, error: "No folder chosen".into() };
    }
    let dest = PathBuf::from(&target_dir).join(format!("omnio-backup-{}", today_iso_date()));
    if let Err(e) = fs::create_dir_all(&dest).await {
        return CopyResult::Err { ok: false, error: e.to_string() };
    }
    let data_dir = &paths::get().data_dir;
    let mut entries = match fs::read_dir(data_dir).await {
        Ok(e) => e,
        Err(e) => return CopyResult::Err { ok: false, error: e.to_string() },
    };
    let mut files = 0usize;
    loop {
        match entries.next_entry().await {
            Ok(Some(e)) => {
                let name = match e.file_name().into_string() {
                    Ok(s) => s,
                    Err(_) => continue,
                };
                if !name.ends_with(".json") {
                    continue;
                }
                let ty = match e.file_type().await {
                    Ok(t) => t,
                    Err(_) => continue,
                };
                if !ty.is_file() {
                    continue;
                }
                if let Err(err) = fs::copy(e.path(), dest.join(&name)).await {
                    return CopyResult::Err { ok: false, error: err.to_string() };
                }
                files += 1;
            }
            Ok(None) => break,
            Err(e) => return CopyResult::Err { ok: false, error: e.to_string() },
        }
    }
    let assets = &paths::get().assets_root;
    if assets.is_dir() {
        let _ = copy_dir_recursive(assets, &dest.join("assets")).await;
    }
    CopyResult::Ok { ok: true, path: dest.display().to_string(), files }
}

#[command]
pub async fn storage_clean_orphan_assets() -> CleanOrphanResult {
    let referenced = match collect_referenced_assets().await {
        Ok(r) => r,
        Err(e) => return CleanOrphanResult::Err { ok: false, error: e },
    };
    let assets_root = &paths::get().assets_root;
    let mut on_disk: Vec<PathBuf> = Vec::new();
    if let Err(e) = walk_dir(assets_root, &mut on_disk).await {
        return CleanOrphanResult::Err { ok: false, error: e.to_string() };
    }
    let mut removed = 0usize;
    let mut bytes = 0u64;
    for abs in &on_disk {
        let rel = match abs.strip_prefix(assets_root) {
            Ok(r) => normalize_asset_ref(&r.to_string_lossy()),
            Err(_) => continue,
        };
        if rel.starts_with("plugins/") {
            continue;
        }
        if rel.starts_with(&format!("{}/", crate::handlers::web_mirror::MIRROR_DIR)) {
            continue;
        }
        if referenced.contains(&rel) {
            continue;
        }
        match fs::metadata(abs).await {
            Ok(meta) => {
                if fs::remove_file(abs).await.is_ok() {
                    removed += 1;
                    bytes += meta.len();
                }
            }
            Err(_) => { }
        }
    }
    CleanOrphanResult::Ok {
        ok: true,
        removed,
        bytes,
        referenced: referenced.len(),
        scanned: on_disk.len(),
    }
}

#[command]
pub async fn storage_rename_all_assets(state: State<'_, AppState>) -> Result<RenameAllResult, ()> {
    let mut data = match read_split_data(&state).await {
        Ok(Some(d)) => d,
        Ok(None) => return Ok(RenameAllResult::Ok { ok: true, renamed: 0, rewrites: Vec::new() }),
        Err(e) => return Ok(RenameAllResult::Err { ok: false, error: e.to_string() }),
    };
    let rewrites = rename_all_assets(&mut data).await;
    if !rewrites.is_empty() {
        if let Err(e) = write_split_data(&state, &data).await {
            return Ok(RenameAllResult::Err { ok: false, error: e.to_string() });
        }
    }
    Ok(RenameAllResult::Ok { ok: true, renamed: rewrites.len(), rewrites })
}

#[command]
pub async fn storage_import_assets_from(source_assets_dir: String) -> ImportAssetsResult {
    if source_assets_dir.is_empty() {
        return ImportAssetsResult::Err { ok: false, error: "No folder chosen".into() };
    }
    let src = PathBuf::from(&source_assets_dir);
    match fs::metadata(&src).await {
        Ok(m) if m.is_dir() => {}
        Ok(_) => return ImportAssetsResult::Err { ok: false, error: "Not a directory".into() },
        Err(e) => return ImportAssetsResult::Err { ok: false, error: e.to_string() },
    }
    let assets_root = &paths::get().assets_root;
    if let Err(e) = fs::create_dir_all(assets_root).await {
        return ImportAssetsResult::Err { ok: false, error: e.to_string() };
    }
    if let Err(e) = copy_dir_recursive(&src, assets_root).await {
        return ImportAssetsResult::Err { ok: false, error: e.to_string() };
    }
    let mut counted = 0usize;
    if let Err(e) = count_files(&src, &mut counted).await {
        return ImportAssetsResult::Err { ok: false, error: e.to_string() };
    }
    ImportAssetsResult::Ok { ok: true, copied: counted }
}

#[command]
pub async fn storage_cleanup_migration_artifacts() -> CleanupArtifactsResult {
    let root = &paths::get().storage_root;
    let targets: [PathBuf; 2] = [
        root.join("data.pre-split.json"),
        root.join("data.pre-restore"),
    ];
    let mut removed = 0usize;
    let mut bytes = 0u64;
    for p in &targets {
        let meta = match fs::metadata(p).await {
            Ok(m) => m,
            Err(_) => continue,
        };
        if meta.is_dir() {
            if let Ok(mut entries) = fs::read_dir(p).await {
                while let Ok(Some(e)) = entries.next_entry().await {
                    if let Ok(sub_meta) = e.metadata().await {
                        bytes += sub_meta.len();
                    }
                }
            }
            if fs::remove_dir_all(p).await.is_ok() {
                removed += 1;
            }
        } else {
            bytes += meta.len();
            if fs::remove_file(p).await.is_ok() {
                removed += 1;
            }
        }
    }
    CleanupArtifactsResult { removed, bytes }
}

pub(crate) async fn collect_referenced_assets() -> Result<HashSet<String>, String> {
    let mut refs: HashSet<String> = HashSet::new();
    let data_dir = &paths::get().data_dir;

    let mut names: Vec<String> =
        paths::CATEGORY_IDS.iter().map(|c| paths::file_for_category(c)).collect();
    names.push("collections.json".into());
    names.push("artists.json".into());
    names.push("arcadeGames.json".into());
    names.push("gachaGames.json".into());

    for name in names {
        let p = data_dir.join(&name);
        let raw = match fs::read_to_string(&p).await {
            Ok(s) => s,
            Err(_) => continue,
        };
        let parsed: serde_json::Value = match serde_json::from_str(&raw) {
            Ok(v) => v,
            Err(_) => continue,
        };
        let arr = match parsed.as_array() {
            Some(a) => a,
            None => continue,
        };
        for it in arr {
            let obj = match it.as_object() {
                Some(o) => o,
                None => continue,
            };
            for key in SCALAR_ASSET_FIELDS {
                if let Some(v) = obj.get(*key) {
                    push_ref(v, &mut refs);
                }
            }
            for list in ["pulls", "events"] {
                for p in obj.get(list).and_then(|v| v.as_array()).into_iter().flatten() {
                    if let Some(v) = p.get("image") {
                        push_ref(v, &mut refs);
                    }
                }
            }
            if let Some(units) = obj.get("units").and_then(|v| v.as_array()) {
                for u in units {
                    if let Some(v) = u.get("portrait") {
                        push_ref(v, &mut refs);
                    }
                    let Some(info) = u.get("info") else { continue };
                    if let Some(v) = info.get("portrait") {
                        push_ref(v, &mut refs);
                    }
                    for list in ["skills", "dupes", "materials", "modules"] {
                        for e in info.get(list).and_then(|v| v.as_array()).into_iter().flatten() {
                            for key in ["icon", "art"] {
                                if let Some(v) = e.get(key) {
                                    push_ref(v, &mut refs);
                                }
                            }
                        }
                    }
                }
            }
            for (key, sub) in ARRAY_ASSET_FIELDS {
                let entries = obj.get(*key).and_then(|v| v.as_array());
                if let Some(entries) = entries {
                    for entry in entries {
                        if let Some(entry_obj) = entry.as_object() {
                            if let Some(v) = entry_obj.get(*sub) {
                                push_ref(v, &mut refs);
                            }
                        }
                    }
                }
            }
        }
    }
    Ok(refs)
}

fn push_ref(v: &serde_json::Value, refs: &mut HashSet<String>) {
    let s = match v.as_str() {
        Some(s) if !s.is_empty() => s,
        _ => return,
    };
    let lower = s.to_ascii_lowercase();
    for prefix in &["data:", "http://", "https:", "file:", "blob:", "omnio-asset:"] {
        if lower.starts_with(prefix) {
            return;
        }
    }
    refs.insert(normalize_asset_ref(s));
}

fn normalize_asset_ref(s: &str) -> String {
    s.replace('\\', "/").trim_start_matches('/').to_string()
}

async fn walk_dir(dir: &Path, out: &mut Vec<PathBuf>) -> std::io::Result<()> {
    if !dir.exists() {
        return Ok(());
    }
    let mut entries = fs::read_dir(dir).await?;
    while let Some(e) = entries.next_entry().await? {
        let ty = e.file_type().await?;
        let full = e.path();
        if ty.is_dir() {
            Box::pin(walk_dir(&full, out)).await?;
        } else if ty.is_file() {
            out.push(full);
        }
    }
    Ok(())
}

async fn count_files(dir: &Path, out: &mut usize) -> std::io::Result<()> {
    if !dir.exists() {
        return Ok(());
    }
    let mut entries = fs::read_dir(dir).await?;
    while let Some(e) = entries.next_entry().await? {
        let ty = e.file_type().await?;
        if ty.is_dir() {
            Box::pin(count_files(&e.path(), out)).await?;
        } else if ty.is_file() {
            *out += 1;
        }
    }
    Ok(())
}

fn today_iso_date() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let days = secs.div_euclid(86_400);
    let (y, m, d) = civil_from_days(days);
    format!("{y:04}-{m:02}-{d:02}")
}

fn civil_from_days(z: i64) -> (i32, u32, u32) {
    let z = z + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    let y = if m <= 2 { y + 1 } else { y };
    (y as i32, m, d)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn asset_refs_compare_in_one_form() {
        assert_eq!(normalize_asset_ref("/photo/Band photo.jpg"), "photo/Band photo.jpg");
        assert_eq!(normalize_asset_ref(r"artists\photo\Band.jpg"), "artists/photo/Band.jpg");
        assert_eq!(normalize_asset_ref("games/cover/x.webp"), "games/cover/x.webp");
    }

    #[test]
    fn leading_slash_refs_protect_their_files() {
        let mut refs = HashSet::new();
        push_ref(&serde_json::json!("/cover/My group cover.jpg"), &mut refs);
        assert!(refs.contains("cover/My group cover.jpg"));
    }
}
