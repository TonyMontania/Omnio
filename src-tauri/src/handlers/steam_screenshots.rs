// The screenshots Steam took of a game (F12), read from Steam's own
// folder on this computer: userdata/<account>/760/remote/<appid>/screenshots.
// Only lists the files; copying them into the library is asset-blob's job.

use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use tauri::command;

fn steam_roots() -> Vec<PathBuf> {
    let mut out: Vec<PathBuf> = Vec::new();
    #[cfg(windows)]
    {
        use winreg::enums::HKEY_CURRENT_USER;
        use winreg::RegKey;
        if let Ok(key) = RegKey::predef(HKEY_CURRENT_USER).open_subkey("Software\\Valve\\Steam") {
            if let Ok(p) = key.get_value::<String, _>("SteamPath") {
                out.push(PathBuf::from(p));
            }
        }
        for var in ["ProgramFiles(x86)", "ProgramFiles"] {
            if let Ok(pf) = std::env::var(var) {
                out.push(Path::new(&pf).join("Steam"));
            }
        }
    }
    if let Some(home) = dirs::home_dir() {
        out.push(home.join(".steam").join("steam"));
        out.push(home.join(".local").join("share").join("Steam"));
        out.push(home.join("Library").join("Application Support").join("Steam"));
    }
    let mut seen = Vec::new();
    out.into_iter()
        .filter(|p| p.join("userdata").is_dir())
        .filter(|p| {
            let key = p.to_string_lossy().to_lowercase().replace('\\', "/");
            if seen.contains(&key) { false } else { seen.push(key); true }
        })
        .collect()
}

fn is_image(p: &Path) -> bool {
    matches!(
        p.extension().and_then(|e| e.to_str()).map(|e| e.to_ascii_lowercase()).as_deref(),
        Some("jpg" | "jpeg" | "png")
    )
}

/// Image files in every account's screenshot folder for this app id,
/// oldest first.
fn list_shots(roots: &[PathBuf], appid: u32) -> Vec<Value> {
    let mut files: Vec<(u128, PathBuf)> = Vec::new();
    for root in roots {
        let Ok(accounts) = std::fs::read_dir(root.join("userdata")) else { continue };
        for account in accounts.flatten() {
            let dir = account.path().join("760").join("remote").join(appid.to_string()).join("screenshots");
            let Ok(entries) = std::fs::read_dir(&dir) else { continue };
            for e in entries.flatten() {
                let p = e.path();
                if !p.is_file() || !is_image(&p) {
                    continue;
                }
                let taken = e
                    .metadata()
                    .and_then(|m| m.modified())
                    .ok()
                    .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                    .map(|d| d.as_millis())
                    .unwrap_or(0);
                files.push((taken, p));
            }
        }
    }
    files.sort();
    files
        .into_iter()
        .map(|(taken, p)| {
            // Steam keeps a small copy of each shot beside it, for previews.
            let thumb = p.parent().zip(p.file_name())
                .map(|(dir, name)| dir.join("thumbnails").join(name))
                .filter(|t| t.is_file());
            json!({
                "path": p.to_string_lossy(),
                "name": p.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default(),
                "takenAt": taken as u64,
                "thumb": thumb.map(|t| t.to_string_lossy().into_owned()),
            })
        })
        .collect()
}

/// `{ ok, data: { files: [{ path, name, takenAt }] } }`, or `{ ok: false, error: "no-steam" }`.
#[command]
pub async fn steam_screenshots(appid: u32) -> Result<Value, ()> {
    let result = tokio::task::spawn_blocking(move || {
        let roots = steam_roots();
        if roots.is_empty() {
            return json!({ "ok": false, "error": "no-steam" });
        }
        json!({ "ok": true, "data": { "files": list_shots(&roots, appid) } })
    })
    .await;
    Ok(result.unwrap_or_else(|e| json!({ "ok": false, "error": e.to_string() })))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lists_images_from_every_account() {
        let root = std::env::temp_dir().join(format!("omnio-steam-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        for (account, name) in [("111", "20240101120000_1.jpg"), ("222", "20240102120000_1.png")] {
            let dir = root.join("userdata").join(account).join("760").join("remote").join("620").join("screenshots");
            std::fs::create_dir_all(dir.join("thumbnails")).unwrap();
            std::fs::write(dir.join(name), b"x").unwrap();
            std::fs::write(dir.join("thumbnails").join(name), b"x").unwrap();
            std::fs::write(dir.join("notes.txt"), b"x").unwrap();
        }
        let files = list_shots(&[root.clone()], 620);
        let mut names: Vec<_> = files.iter().map(|f| f["name"].as_str().unwrap().to_string()).collect();
        names.sort();
        assert_eq!(names, ["20240101120000_1.jpg", "20240102120000_1.png"]);
        assert!(files.iter().all(|f| f["thumb"].as_str().is_some_and(|t| t.contains("thumbnails"))));
        assert!(list_shots(&[root.clone()], 999).is_empty());
        let _ = std::fs::remove_dir_all(&root);
    }
}
