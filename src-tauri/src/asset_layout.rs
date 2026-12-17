// Where each image and file of the library lives on disk:
//
//   assets/<Library>/<Owner>/<Kind>/<file>
//   assets/Juegos/A Hat in Time/Portadas/A Hat in Time cover.png
//   assets/Games/A Hat in Time/DLC/Seal the Deal cover.png
//
// Library and kind folders are named in the interface language, so
// switching the language moves everything to the matching names on the
// next save. The owner folder is the item's title (or the artist's /
// group's name). New files are first written to a staging folder
// (images.rs) and moved here by the save pass in data.rs, which reports
// every move to the renderer.
//
// Windows doesn't tell "games" from "Games": a folder that differs only
// in case is renamed to the expected case instead of being treated as
// another folder, so paths written here match what's on disk on every
// platform the library syncs to.

use crate::paths;
use crate::util::{file_exists, safe_relative};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tokio::fs;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Lang {
    En,
    Es,
    Pt,
    Fr,
}

impl Lang {
    pub fn from_code(code: Option<&str>) -> Lang {
        match code {
            Some("es") => Lang::Es,
            Some("pt") => Lang::Pt,
            Some("fr") => Lang::Fr,
            _ => Lang::En,
        }
    }

    fn pick(self, [en, es, pt, fr]: [&'static str; 4]) -> &'static str {
        match self {
            Lang::En => en,
            Lang::Es => es,
            Lang::Pt => pt,
            Lang::Fr => fr,
        }
    }
}

/// Library folder for a category id (plus "artists" / "groups").
pub fn library_folder(cat: &str, lang: Lang) -> Option<&'static str> {
    let names = match cat {
        "videojuegos" => ["Games", "Juegos", "Jogos", "Jeux"],
        "musica" => ["Music", "Música", "Música", "Musique"],
        "peliculas" => ["Movies", "Películas", "Filmes", "Films"],
        "series" => ["Series", "Series", "Séries", "Séries"],
        "anime" => ["Anime", "Anime", "Anime", "Anime"],
        "donghua" => ["Donghua", "Donghua", "Donghua", "Donghua"],
        "manga" => ["Manga", "Manga", "Mangá", "Manga"],
        "manhwa" => ["Manhwa", "Manhwa", "Manhwa", "Manhwa"],
        "manhua" => ["Manhua", "Manhua", "Manhua", "Manhua"],
        "comics_west" => ["Western Comics", "Cómics occidentales", "Quadrinhos ocidentais", "Comics occidentaux"],
        "light_novels" => ["Light Novels", "Novelas ligeras", "Light novels", "Light novels"],
        "libros" => ["Books", "Libros", "Livros", "Livres"],
        "visual_novels" => ["Visual Novels", "Novelas visuales", "Visual novels", "Visual novels"],
        "board_games" => ["Board Games", "Juegos de mesa", "Jogos de tabuleiro", "Jeux de société"],
        "figures" => ["Figures", "Figuras", "Figuras", "Figurines"],
        "tcg_cards" => ["Trading Cards", "Cartas coleccionables", "Cartas colecionáveis", "Cartes à collectionner"],
        "artists" => ["Artists", "Artistas", "Artistas", "Artistes"],
        "groups" => ["Groups", "Grupos", "Grupos", "Groupes"],
        "arcade" => ["Arcade", "Arcade", "Arcade", "Arcade"],
        "gacha" => ["Gacha", "Gacha", "Gacha", "Gacha"],
        _ => return None,
    };
    Some(lang.pick(names))
}

/// Folder for one kind of file inside a library.
pub fn kind_folder(kind: &str, lang: Lang) -> &'static str {
    lang.pick(match kind {
        "cover" => ["Covers", "Portadas", "Capas", "Couvertures"],
        "banner" => ["Banners", "Banners", "Banners", "Bannières"],
        "logo" => ["Logos", "Logos", "Logos", "Logos"],
        "photo" => ["Photos", "Fotos", "Fotos", "Photos"],
        "volumes" => ["Volumes", "Tomos", "Volumes", "Volumes"],
        "singles" => ["Singles", "Sencillos", "Singles", "Singles"],
        "editions" => ["Editions", "Ediciones", "Edições", "Éditions"],
        "bundle" => ["Bundle", "Paquete", "Pacote", "Pack"],
        "dlc" => ["DLC", "DLC", "DLC", "DLC"],
        "screenshots" => ["Screenshots", "Capturas", "Capturas de tela", "Captures d'écran"],
        "saves" => ["Saves", "Partidas guardadas", "Jogos salvos", "Sauvegardes"],
        "achievements" => ["Achievements", "Logros", "Conquistas", "Succès"],
        "portrait" => ["Portraits", "Retratos", "Retratos", "Portraits"],
        "skills" => ["Skills", "Habilidades", "Habilidades", "Compétences"],
        "pulls" => ["Pulls", "Tiradas", "Tiragens", "Tirages"],
        "events" => ["Events", "Eventos", "Eventos", "Événements"],
        _ => ["Other", "Otros", "Outros", "Autres"],
    })
}

/// "<Library>/<Owner>/<Kind>" for one file, or None when the library is
/// unknown or the owner has no usable name.
pub fn target_dir(cat: &str, kind: &str, owner: &str, lang: Lang) -> Option<String> {
    let lib = library_folder(cat, lang)?;
    let owner = owner.trim().trim_end_matches(['.', ' ']);
    if owner.is_empty() {
        return None;
    }
    Some(format!("{lib}/{owner}/{}", kind_folder(kind, lang)))
}

fn split_rel(rel: &str) -> (&str, &str) {
    match rel.rsplit_once('/') {
        Some((dir, name)) => (dir, name),
        None => ("", rel),
    }
}

fn same_dir(a: &str, b: &str) -> bool {
    if cfg!(windows) { a.to_lowercase() == b.to_lowercase() } else { a == b }
}

/// On Windows, renames any existing folder along `rel_dir` whose name
/// differs from the wanted one only in case. Elsewhere such folders are
/// different folders and nothing needs fixing.
async fn ensure_dir_case(rel_dir: &str) {
    if !cfg!(windows) {
        return;
    }
    let mut current = paths::get().assets_root.clone();
    for part in rel_dir.split('/') {
        let mut found: Option<String> = None;
        if let Ok(mut entries) = fs::read_dir(&current).await {
            while let Ok(Some(e)) = entries.next_entry().await {
                let name = e.file_name().to_string_lossy().to_string();
                if name.to_lowercase() == part.to_lowercase() {
                    found = Some(name);
                    break;
                }
            }
        }
        if let Some(name) = found {
            if name != part {
                // Case-only rename needs a stop in between on Windows.
                let from = current.join(&name);
                let tmp = current.join(format!("{part}.omnio-case"));
                if fs::rename(&from, &tmp).await.is_ok() && fs::rename(&tmp, current.join(part)).await.is_err() {
                    let _ = fs::rename(&tmp, &from).await;
                }
            }
        }
        current = current.join(part);
    }
}

/// Removes now-empty folders from `dir` up towards the assets root.
async fn prune_empty_dirs(dir: &Path) {
    let root = paths::get().assets_root.clone();
    let mut cur: Option<PathBuf> = Some(dir.to_path_buf());
    while let Some(d) = cur {
        if d == root || !d.starts_with(&root) || d.parent() == Some(root.as_path()) && d.ends_with("plugins") {
            break;
        }
        // remove_dir only succeeds on an empty folder.
        if fs::remove_dir(&d).await.is_err() {
            break;
        }
        cur = d.parent().map(Path::to_path_buf);
    }
}

async fn free_name(dir: &Path, stem: &str, ext: &str, current: Option<&Path>) -> PathBuf {
    let dot = if ext.is_empty() { String::new() } else { format!(".{ext}") };
    let mut candidate = dir.join(format!("{stem}{dot}"));
    let mut n = 2u32;
    while file_exists(&candidate).await {
        if let Some(cur) = current {
            if candidate.to_string_lossy().to_lowercase() == cur.to_string_lossy().to_lowercase() {
                return candidate;
            }
        }
        candidate = dir.join(format!("{stem} {n}{dot}"));
        n += 1;
        if n > 999 {
            break;
        }
    }
    candidate
}

/// Moves (and renames, when `desired_stem` is given) one stored file to
/// `desired_dir`. Returns the new relative path, or None when nothing
/// changed or the file isn't there.
pub async fn place(rel: &str, desired_dir: &str, desired_stem: Option<&str>) -> Option<String> {
    let (dir, name) = split_rel(rel);
    let (stem, ext) = match name.rsplit_once('.') {
        Some((s, e)) => (s, e),
        None => (name, ""),
    };
    let stem_ok = match desired_stem {
        None => true,
        Some(want) => stem == want || stem.strip_prefix(want).is_some_and(|rest| {
            rest.strip_prefix(' ').is_some_and(|n| !n.is_empty() && n.chars().all(|c| c.is_ascii_digit()))
        }),
    };
    if dir == desired_dir && stem_ok {
        return None;
    }
    let abs = safe_relative(rel)?;
    if !file_exists(&abs).await {
        return None;
    }
    ensure_dir_case(desired_dir).await;
    let root = paths::get().assets_root.clone();
    let target_dir = root.join(desired_dir);
    if fs::create_dir_all(&target_dir).await.is_err() {
        return None;
    }
    let new_stem = if stem_ok { stem } else { desired_stem.unwrap_or(stem) };
    let target = if same_dir(dir, desired_dir) && stem_ok {
        // Only the case of the folder changed: same file, new spelling.
        target_dir.join(name)
    } else {
        free_name(&target_dir, new_stem, ext, Some(&abs)).await
    };
    let moved = target.to_string_lossy().to_lowercase() == abs.to_string_lossy().to_lowercase()
        || fs::rename(&abs, &target).await.is_ok();
    if !moved {
        return None;
    }
    if let Some(old_dir) = abs.parent() {
        if !same_dir(dir, desired_dir) {
            prune_empty_dirs(old_dir).await;
        }
    }
    let new_rel = target.strip_prefix(&root).ok()?.to_string_lossy().replace('\\', "/");
    if new_rel == rel { None } else { Some(new_rel) }
}

// -- Stray copies --------------------------------------------------------
//
// Phone sync used to copy every file one side had and the other didn't,
// so a device still on an older folder layout sent back copies of files
// already moved here (Games/cover/x.png next to Juegos/X/Portadas/x.png).
// A copy is a file nothing in the library points to, with the same name
// and size as one that is used. Copies are deleted and their emptied
// folders removed. Files changed in the last hour are left alone, since
// an editor may be holding one it just saved.

fn ref_key(rel: &str) -> String {
    if cfg!(windows) { rel.to_lowercase() } else { rel.to_string() }
}

/// Every file under the assets folder (the old `plugins/` folder aside): relative path, size, modified time.
async fn all_asset_files() -> Vec<(String, u64, Option<std::time::SystemTime>)> {
    let root = paths::get().assets_root.clone();
    let mut out = Vec::new();
    let mut stack = vec![root.clone()];
    while let Some(dir) = stack.pop() {
        let Ok(mut entries) = fs::read_dir(&dir).await else { continue };
        while let Ok(Some(e)) = entries.next_entry().await {
            let p = e.path();
            let Ok(meta) = e.metadata().await else { continue };
            if meta.is_dir() {
                // The old `plugins/` folder and the offline copies of web files aren't the library's.
                let offline = p.strip_prefix(&root).is_ok_and(|r| r.to_string_lossy().replace('\\', "/") == crate::handlers::web_mirror::MIRROR_DIR);
                if !(dir == root && e.file_name() == "plugins") && !offline {
                    stack.push(p);
                }
            } else if let Ok(rel) = p.strip_prefix(&root) {
                let rel = rel.to_string_lossy().replace('\\', "/");
                out.push((rel, meta.len(), meta.modified().ok()));
            }
        }
    }
    out
}

fn collect_strings(v: &serde_json::Value, out: &mut std::collections::HashSet<String>) {
    match v {
        serde_json::Value::String(s) if s.contains('/') && s.len() < 1024 => { out.insert(ref_key(s)); }
        serde_json::Value::Array(a) => a.iter().for_each(|x| collect_strings(x, out)),
        serde_json::Value::Object(o) => o.values().for_each(|x| collect_strings(x, out)),
        _ => {}
    }
}

/// Every path-like string in a JSON file, or in all JSON files under a
/// folder, so the old `data/plugins/` files and items in the trash count as using
/// their files.
async fn strings_in_json(path: &Path, out: &mut std::collections::HashSet<String>) {
    let mut stack = vec![path.to_path_buf()];
    while let Some(p) = stack.pop() {
        if p.is_dir() {
            let Ok(mut entries) = fs::read_dir(&p).await else { continue };
            while let Ok(Some(e)) = entries.next_entry().await {
                stack.push(e.path());
            }
        } else if p.extension().is_some_and(|x| x == "json") {
            if let Ok(raw) = fs::read(&p).await {
                if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&raw) {
                    collect_strings(&v, out);
                }
            }
        }
    }
}

/// Deletes stray copies of files the library uses. Returns how many went.
pub async fn remove_stray_copies(referenced: &std::collections::HashSet<String>) -> usize {
    let mut refs: std::collections::HashSet<String> = referenced.iter().map(|r| ref_key(r)).collect();
    let data_dir = paths::get().data_dir.clone();
    strings_in_json(&data_dir.join("plugins"), &mut refs).await;
    strings_in_json(&data_dir.join("deletions.json"), &mut refs).await;
    let files = all_asset_files().await;
    let name_of = |rel: &str| rel.rsplit('/').next().unwrap_or(rel).to_lowercase();
    let used: std::collections::HashSet<(String, u64)> = files
        .iter()
        .filter(|(rel, _, _)| refs.contains(&ref_key(rel)))
        .map(|(rel, size, _)| (name_of(rel), *size))
        .collect();
    let hour_ago = std::time::SystemTime::now() - std::time::Duration::from_secs(3600);
    let root = paths::get().assets_root.clone();
    let mut removed = 0;
    for (rel, size, modified) in &files {
        if refs.contains(&ref_key(rel)) || !used.contains(&(name_of(rel), *size)) {
            continue;
        }
        if modified.is_some_and(|m| m > hour_ago) {
            continue;
        }
        let abs = root.join(rel);
        if fs::remove_file(&abs).await.is_ok() {
            removed += 1;
            if let Some(dir) = abs.parent() {
                prune_empty_dirs(dir).await;
            }
        }
    }
    removed
}

// -- Moves journal -----------------------------------------------------
//
// Every move is remembered in data/asset-moves.json, so a path written
// before the move (a restored backup, a copy synced from another device,
// an editor that was open) still finds its file.

static JOURNAL: Mutex<Option<HashMap<String, String>>> = Mutex::new(None);
const JOURNAL_FILE: &str = "asset-moves.json";
const MAX_JOURNAL: usize = 100_000;

async fn journal_loaded() {
    if JOURNAL.lock().map(|j| j.is_some()).unwrap_or(true) {
        return;
    }
    let path = paths::get().data_dir.join(JOURNAL_FILE);
    let map: HashMap<String, String> = match fs::read(&path).await {
        Ok(bytes) => serde_json::from_slice(&bytes).unwrap_or_default(),
        Err(_) => HashMap::new(),
    };
    if let Ok(mut j) = JOURNAL.lock() {
        if j.is_none() {
            *j = Some(map);
        }
    }
}

/// Paths the journal links to `rel`: its later moves first, then any path
/// moved into one of those. Moves can go back and forth (two saves that
/// overlapped while the language changed), so this stops on a repeat
/// instead of following a loop.
fn journal_neighbours(map: &HashMap<String, String>, rel: &str) -> Vec<String> {
    let mut seen: std::collections::HashSet<String> = std::collections::HashSet::new();
    let mut order: Vec<String> = Vec::new();
    seen.insert(rel.to_string());
    let mut cur = rel.to_string();
    while let Some(next) = map.get(&cur) {
        if !seen.insert(next.clone()) {
            break;
        }
        order.push(next.clone());
        cur = next.clone();
    }
    let mut i = 0;
    let mut queue: Vec<String> = std::iter::once(rel.to_string()).chain(order.iter().cloned()).collect();
    while i < queue.len() && order.len() < 64 {
        let at = queue[i].clone();
        i += 1;
        for (from, to) in map {
            if to == &at && seen.insert(from.clone()) {
                order.push(from.clone());
                queue.push(from.clone());
            }
        }
    }
    order
}

/// Where a path that no longer exists was moved to, if that file is there.
pub async fn moved_to(rel: &str) -> Option<String> {
    journal_loaded().await;
    let candidates = {
        let j = JOURNAL.lock().ok()?;
        journal_neighbours(j.as_ref()?, rel)
    };
    for c in candidates {
        if let Some(abs) = safe_relative(&c) {
            if file_exists(&abs).await {
                return Some(c);
            }
        }
    }
    None
}

/// Remembers a batch of moves (old path → new path).
pub async fn record_moves(moves: &[(String, String)]) {
    if moves.is_empty() {
        return;
    }
    journal_loaded().await;
    let json = {
        let Ok(mut j) = JOURNAL.lock() else { return };
        let map = j.get_or_insert_with(HashMap::new);
        for (from, to) in moves {
            if from != to {
                map.insert(from.clone(), to.clone());
            }
        }
        if map.len() > MAX_JOURNAL {
            map.clear();
        }
        serde_json::to_vec(map).unwrap_or_default()
    };
    let dir = &paths::get().data_dir;
    let _ = fs::create_dir_all(dir).await;
    let _ = fs::write(dir.join(JOURNAL_FILE), json).await;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn journal_loops_still_lead_somewhere() {
        let mut map = HashMap::new();
        map.insert("games/cover/a.png".to_string(), "Juegos/A/Portadas/a.png".to_string());
        map.insert("Juegos/A/Portadas/a.png".to_string(), "Games/A/Covers/a.png".to_string());
        map.insert("Games/A/Covers/a.png".to_string(), "Juegos/A/Portadas/a.png".to_string());
        let n = journal_neighbours(&map, "Juegos/A/Portadas/a.png");
        assert_eq!(n[0], "Games/A/Covers/a.png");
        assert!(n.contains(&"games/cover/a.png".to_string()));
        assert!(!n.contains(&"Juegos/A/Portadas/a.png".to_string()));
    }

    #[test]
    fn folders_follow_the_language() {
        assert_eq!(target_dir("videojuegos", "cover", "A Hat in Time", Lang::Es).as_deref(), Some("Juegos/A Hat in Time/Portadas"));
        assert_eq!(target_dir("videojuegos", "dlc", "A Hat in Time", Lang::En).as_deref(), Some("Games/A Hat in Time/DLC"));
        assert_eq!(target_dir("artists", "photo", "Metallica", Lang::Es).as_deref(), Some("Artistas/Metallica/Fotos"));
        assert_eq!(target_dir("board_games", "cover", "Wingspan", Lang::Pt).as_deref(), Some("Jogos de tabuleiro/Wingspan/Capas"));
        assert_eq!(target_dir("videojuegos", "screenshots", "Celeste", Lang::Fr).as_deref(), Some("Jeux/Celeste/Captures d'écran"));
        assert_eq!(Lang::from_code(Some("pt")), Lang::Pt);
        assert_eq!(Lang::from_code(Some("fr")), Lang::Fr);
        assert_eq!(Lang::from_code(Some("de")), Lang::En);
        assert_eq!(target_dir("plugin-thing", "cover", "X", Lang::En), None);
        assert_eq!(target_dir("musica", "cover", "  ", Lang::En), None);
    }

    #[tokio::test]
    async fn files_move_into_their_owner_folder_and_back_when_the_language_changes() {
        let root = std::env::temp_dir().join(format!("omnio-layout-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        let assets = paths::init_for_tests(root.clone()).assets_root.clone();
        std::fs::create_dir_all(assets.join("games/cover")).unwrap();
        std::fs::write(assets.join("games/cover/A Hat in Time cover.png"), b"img").unwrap();
        std::fs::write(assets.join("games/cover/other.png"), b"img2").unwrap();

        // Staging file → Spanish layout, renamed to the wanted name.
        let es = target_dir("videojuegos", "cover", "A Hat in Time", Lang::Es).unwrap();
        let moved = place("games/cover/other.png", &es, Some("A Hat in Time cover")).await.unwrap();
        assert_eq!(moved, "Juegos/A Hat in Time/Portadas/A Hat in Time cover.png");
        // A second file with the same wanted name gets " 2".
        let second = place("games/cover/A Hat in Time cover.png", &es, Some("A Hat in Time cover")).await.unwrap();
        assert_eq!(second, "Juegos/A Hat in Time/Portadas/A Hat in Time cover 2.png");
        // The emptied staging folder is gone.
        assert!(!assets.join("games/cover").exists());
        // Already in place: nothing to do.
        assert_eq!(place(&moved, &es, Some("A Hat in Time cover")).await, None);

        // Switching to English moves it again.
        let en = target_dir("videojuegos", "cover", "A Hat in Time", Lang::En).unwrap();
        let back = place(&moved, &en, Some("A Hat in Time cover")).await.unwrap();
        assert_eq!(back, "Games/A Hat in Time/Covers/A Hat in Time cover.png");
        assert!(assets.join(&back).exists());
        // Missing files are left alone.
        assert_eq!(place("Games/Nope/Covers/x.png", &en, None).await, None);

        // A path from before the moves still finds the file.
        record_moves(&[("games/cover/other.png".into(), moved.clone()), (moved.clone(), back.clone())]).await;
        assert_eq!(moved_to("games/cover/other.png").await.as_deref(), Some(back.as_str()));
        assert_eq!(moved_to("games/cover/never.png").await, None);

        // A copy synced back to the old folder goes; files nothing uses
        // but with no used twin stay.
        std::fs::create_dir_all(assets.join("Old/cover")).unwrap();
        std::fs::write(assets.join("Old/cover/A Hat in Time cover.png"), b"img2").unwrap();
        std::fs::write(assets.join("Old/cover/lonely.png"), b"zz").unwrap();
        let old = std::time::SystemTime::now() - std::time::Duration::from_secs(7200);
        for f in ["Old/cover/A Hat in Time cover.png", "Old/cover/lonely.png"] {
            std::fs::File::options().write(true).open(assets.join(f)).unwrap().set_modified(old).unwrap();
        }
        let refs: std::collections::HashSet<String> = [back.clone()].into_iter().collect();
        assert_eq!(remove_stray_copies(&refs).await, 1);
        assert!(!assets.join("Old/cover/A Hat in Time cover.png").exists());
        assert!(assets.join("Old/cover/lonely.png").exists());
        assert!(assets.join(&back).exists());
        let _ = std::fs::remove_dir_all(&root);
    }
}
