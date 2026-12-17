use std::path::{Path, PathBuf};
use std::sync::OnceLock;
use tauri::{AppHandle, Manager};

pub const CATEGORY_IDS: &[&str] = &[
    "videojuegos", "musica", "peliculas", "series",
    "anime", "donghua",
    "manga", "manhwa", "manhua", "comics_west", "light_novels",
    "libros",
    "visual_novels",
    "board_games",
    "figures",
    "tcg_cards",
];

pub fn category_filename(cat: &str) -> &'static str {
    match cat {
        "videojuegos"   => "games",
        "musica"        => "music",
        "peliculas"     => "movies",
        "anime"         => "anime",
        "donghua"       => "donghua",
        "series"        => "series",
        "manga"         => "manga",
        "manhwa"        => "manhwa",
        "manhua"        => "manhua",
        "comics_west"   => "comics_west",
        "light_novels"  => "light_novels",
        "libros"        => "books",
        "visual_novels" => "visual_novels",
        "board_games"   => "board_games",
        "figures"       => "figures",
        "tcg_cards"     => "tcg_cards",
        _ => "",
    }
}

pub fn file_for_category(cat: &str) -> String {
    let stem = category_filename(cat);
    if stem.is_empty() {
        format!("{cat}.json")
    } else {
        format!("{stem}.json")
    }
}

pub fn asset_folder_for_category(cat: &str) -> &str {
    let folder = category_filename(cat);
    if folder.is_empty() { cat } else { folder }
}

pub const TOP_SLICES: &[&str] = &[
    "collections", "artists", "settings", "customOrders", "arcadeGames", "gachaGames", "smartLists", "playlists", "tierLists",
    "deletions",
];

pub fn is_blob_kind(kind: &str) -> bool {
    matches!(kind, "saves" | "screenshots")
}

pub const BACKUP_COUNT: usize = 5;

pub struct Paths {
    pub storage_root: PathBuf,
    pub legacy_data_file: PathBuf,
    pub assets_root: PathBuf,
    pub data_dir: PathBuf,
    pub backups_dir: PathBuf,
    pub cache_dir: PathBuf,
}

impl Paths {
    fn from_root(storage_root: PathBuf) -> Self {
        let data_dir = storage_root.join("data");
        let backups_dir = data_dir.join("backups");
        Self {
            legacy_data_file: storage_root.join("data.json"),
            assets_root: storage_root.join("assets"),
            data_dir,
            backups_dir,
            cache_dir: storage_root.join("cache"),
            storage_root,
        }
    }
}

pub enum WindowsInstall {
    Msi,
    Nsis,
}

pub fn windows_install_kind(exe: &Path) -> Option<WindowsInstall> {
    let p = exe.to_string_lossy().to_lowercase().replace('/', "\\");
    if p.contains("\\program files\\") || p.contains("\\program files (x86)\\") {
        Some(WindowsInstall::Msi)
    } else if p.contains("\\appdata\\local\\programs\\") {
        Some(WindowsInstall::Nsis)
    } else {
        None
    }
}

fn is_dev_binary(exe: &Path) -> bool {
    exe.components().any(|c| c.as_os_str() == "target")
}

fn portable_dir() -> Option<PathBuf> {
    if let Ok(dir) = std::env::var("PORTABLE_EXECUTABLE_DIR") {
        if !dir.is_empty() {
            return Some(PathBuf::from(dir));
        }
    }
    if !cfg!(target_os = "windows") {
        return None;
    }
    let exe = std::env::current_exe().ok()?;
    if is_dev_binary(&exe) || windows_install_kind(&exe).is_some() {
        return None;
    }
    exe.parent().map(Path::to_path_buf)
}

fn compute_storage_root(app: &AppHandle) -> Result<PathBuf, String> {
    if let Some(dir) = portable_dir() {
        return Ok(dir);
    }
    app.path()
        .app_data_dir()
        .map_err(|e| format!("app_data_dir: {e}"))
}

pub async fn migrate_from_install_dir(root: &Path) {
    if cfg!(mobile) {
        return;
    }
    let Ok(exe) = std::env::current_exe() else { return };
    let Some(old_root) = exe.parent() else { return };
    if old_root == root || is_dev_binary(&exe) {
        return;
    }
    let old_data = old_root.join("data");
    if tokio::fs::metadata(&old_data).await.is_err() || tokio::fs::metadata(root.join("data")).await.is_ok() {
        return;
    }
    if let Err(e) = tokio::fs::create_dir_all(root).await {
        eprintln!("[paths] cannot create {}: {e}", root.display());
        return;
    }
    for name in ["data", "assets"] {
        let src = old_root.join(name);
        if tokio::fs::metadata(&src).await.is_err() {
            continue;
        }
        let dst = root.join(name);
        if tokio::fs::rename(&src, &dst).await.is_ok() {
            continue;
        }
        if let Err(e) = crate::util::copy_dir_recursive(&src, &dst).await {
            eprintln!("[paths] moving {} failed: {e}", src.display());
            if name == "data" {
                let _ = tokio::fs::remove_dir_all(&dst).await;
                return;
            }
        }
    }
    eprintln!("[paths] moved library from {} to {}", old_root.display(), root.display());
}

pub async fn move_caches_out_of_data(p: &Paths) {
    let moves = [
        (p.data_dir.join("anidb-titles.xml"), p.cache_dir.join("anidb-titles.xml")),
        (p.data_dir.join("cache"), p.cache_dir.clone()),
    ];
    for (src, dst) in moves {
        if tokio::fs::metadata(&src).await.is_err() {
            continue;
        }
        if let Some(parent) = dst.parent() {
            let _ = tokio::fs::create_dir_all(parent).await;
        }
        if tokio::fs::metadata(&dst).await.is_err() && tokio::fs::rename(&src, &dst).await.is_ok() {
            continue;
        }
        if src.is_dir() {
            let _ = crate::util::copy_dir_recursive(&src, &dst).await;
            let _ = tokio::fs::remove_dir_all(&src).await;
        } else {
            let _ = tokio::fs::remove_file(&src).await;
        }
    }
}

static PATHS: OnceLock<Paths> = OnceLock::new();

pub fn init(app: &AppHandle) -> Result<(), String> {
    let root = compute_storage_root(app)?;
    let paths = Paths::from_root(root);
    PATHS.set(paths).map_err(|_| "paths::init called twice".to_string())
}

pub fn get() -> &'static Paths {
    PATHS.get().expect("paths::get called before paths::init")
}

#[cfg(test)]
pub fn init_for_tests(root: PathBuf) -> &'static Paths {
    PATHS.get_or_init(|| Paths::from_root(root))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn non_library_images_get_their_own_folder() {
        assert_eq!(asset_folder_for_category("videojuegos"), "games");
        assert_eq!(asset_folder_for_category("artists"), "artists");
        assert_eq!(asset_folder_for_category("groups"), "groups");
    }

    #[tokio::test]
    async fn downloads_move_out_of_the_library_folder() {
        let root = std::env::temp_dir().join(format!("omnio-caches-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        let p = Paths::from_root(root.clone());
        std::fs::create_dir_all(p.data_dir.join("cache/arknights")).unwrap();
        std::fs::write(p.data_dir.join("anidb-titles.xml"), b"<animetitles/>").unwrap();
        std::fs::write(p.data_dir.join("cache/searches.json"), b"{}").unwrap();
        std::fs::write(p.data_dir.join("cache/arknights/char.json"), b"{}").unwrap();
        std::fs::write(p.data_dir.join("games.json"), b"[]").unwrap();

        move_caches_out_of_data(&p).await;

        assert!(p.cache_dir.join("anidb-titles.xml").exists());
        assert!(p.cache_dir.join("searches.json").exists());
        assert!(p.cache_dir.join("arknights/char.json").exists());
        assert!(!p.data_dir.join("anidb-titles.xml").exists());
        assert!(!p.data_dir.join("cache").exists());
        assert!(p.data_dir.join("games.json").exists());
        let _ = std::fs::remove_dir_all(&root);
    }
}
