// Gacha history import for HoYoverse games (Genshin Impact, Honkai: Star
// Rail). Opening the pull history in the game leaves a link with a
// temporary key (authkey, valid about a day) in the game's web cache; the
// same link reads the player's history from the game's record API, which
// keeps about six months. `gacha_find_history_url` digs the newest link
// out of the cache; `gacha_fetch_history` pages through every banner.
//
// The link gives access to the player's history, so it is never stored or
// written to logs, and errors never repeat it.

use crate::net::get_http_client;
use crate::state::AppState;
use serde::Serialize;
use serde_json::Value;
use std::path::{Path, PathBuf};
use tauri::{command, State};

#[derive(Serialize)]
#[serde(untagged)]
pub enum FindResult {
    Ok { ok: bool, url: String, found: String },
    Err { ok: bool, error: String },
}

fn fail(msg: impl Into<String>) -> FindResult {
    FindResult::Err { ok: false, error: msg.into() }
}

struct GameSpec {
    /// Player.log / output_log.txt under %USERPROFILE%\AppData\LocalLow.
    logs: &'static [&'static str],
    /// Name of the game's data folder, as it shows in the log.
    data_dirs: &'static [&'static str],
}

fn spec(game: &str) -> Option<GameSpec> {
    match game {
        "genshin" => Some(GameSpec {
            logs: &["miHoYo/Genshin Impact/output_log.txt", "miHoYo/原神/output_log.txt"],
            data_dirs: &["GenshinImpact_Data", "YuanShen_Data"],
        }),
        "hsr" => Some(GameSpec {
            logs: &["Cognosphere/Star Rail/Player.log", "miHoYo/崩坏：星穹铁道/Player.log"],
            data_dirs: &["StarRail_Data"],
        }),
        _ => None,
    }
}

/// The game's data folder, from the path its log prints at start-up.
fn data_dir_from_log(log: &str, names: &[&str]) -> Option<PathBuf> {
    for line in log.lines() {
        for name in names {
            if let Some(end) = line.find(name) {
                // The path starts at a drive letter ("D:/Games/...").
                let head = &line[..end + name.len()];
                if let Some(start) = head.char_indices().find(|(i, c)| c.is_ascii_alphabetic() && head[i + 1..].starts_with(":/")).map(|(i, _)| i) {
                    let p = PathBuf::from(&head[start..]);
                    if p.exists() {
                        return Some(p);
                    }
                }
            }
        }
    }
    None
}

/// The newest webCaches/<version>/Cache/Cache_Data/data_2 under the data folder.
fn newest_cache(data_dir: &Path) -> Option<PathBuf> {
    let caches = data_dir.join("webCaches");
    let mut best: Option<(std::time::SystemTime, PathBuf)> = None;
    let mut candidates = vec![caches.join("Cache/Cache_Data/data_2")];
    if let Ok(entries) = std::fs::read_dir(&caches) {
        for e in entries.flatten() {
            candidates.push(e.path().join("Cache/Cache_Data/data_2"));
        }
    }
    for c in candidates {
        if let Ok(m) = std::fs::metadata(&c).and_then(|m| m.modified()) {
            if best.as_ref().is_none_or(|(t, _)| m > *t) {
                best = Some((m, c));
            }
        }
    }
    best.map(|(_, p)| p)
}

/// The last pull-history link in a cache file.
fn last_history_link(bytes: &[u8]) -> Option<String> {
    let text = String::from_utf8_lossy(bytes);
    let mut found = None;
    let mut rest: &str = &text;
    while let Some(i) = rest.find("https://") {
        let tail = &rest[i..];
        let end = tail.find(|c: char| c.is_whitespace() || c == '\0' || c == '"' || c == '\u{FFFD}').unwrap_or(tail.len());
        let link = &tail[..end];
        if link.contains("authkey=") && (link.contains("getGachaLog") || link.contains("gacha")) {
            found = Some(link.to_string());
        }
        rest = &tail[end.max(8)..];
    }
    found
}

#[command]
pub async fn gacha_find_history_url(game: String) -> FindResult {
    let Some(spec) = spec(&game) else { return fail("This game can't import its history yet") };
    let Some(home) = std::env::var_os("USERPROFILE").map(PathBuf::from) else { return fail("Couldn't find your user folder") };
    let low = home.join("AppData/LocalLow");
    let mut data_dir = None;
    for log in spec.logs {
        if let Ok(text) = std::fs::read(low.join(log)) {
            if let Some(d) = data_dir_from_log(&String::from_utf8_lossy(&text), spec.data_dirs) {
                data_dir = Some(d);
                break;
            }
        }
    }
    let Some(data_dir) = data_dir else {
        return fail("Couldn't find the game on this PC. Open it once, or paste the history link instead.");
    };
    let Some(cache) = newest_cache(&data_dir) else {
        return fail("Open the pull history inside the game, then try again.");
    };
    let bytes = match std::fs::read(&cache) {
        Ok(b) => b,
        Err(e) => return fail(format!("Couldn't read the game's cache: {e}")),
    };
    match last_history_link(&bytes) {
        Some(url) => {
            let found = std::fs::metadata(&cache).and_then(|m| m.modified()).ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_millis().to_string())
                .unwrap_or_default();
            FindResult::Ok { ok: true, url, found }
        }
        None => fail("Open the pull history inside the game, then try again."),
    }
}

// -- Fetching ----------------------------------------------------------

#[derive(Serialize)]
pub struct HistoryRecord {
    id: String,
    /// Banner type as the game numbers it (301, 302, 11, 12…).
    #[serde(rename = "type")]
    kind: String,
    name: String,
    /// "Character", "Weapon", "Light Cone".
    item: String,
    rank: u32,
    time: String,
}

#[derive(Serialize)]
#[serde(untagged)]
pub enum FetchResult {
    Ok { ok: bool, records: Vec<HistoryRecord>, uid: String },
    Err { ok: bool, error: String },
}

fn query_of(url: &str) -> Vec<(String, String)> {
    let q = url.split_once('?').map(|(_, q)| q).unwrap_or("");
    let q = q.split('#').next().unwrap_or(q);
    q.split('&')
        .filter_map(|kv| kv.split_once('='))
        .map(|(k, v)| (k.to_string(), urlencoding::decode(v).map(|s| s.into_owned()).unwrap_or_else(|_| v.to_string())))
        .collect()
}

/// Record API for the game and server the link belongs to.
fn api_for(game: &str, url: &str) -> Option<&'static str> {
    let china = url.contains("mihoyo.com");
    match (game, china) {
        ("genshin", false) => Some("https://public-operation-hk4e-sg.hoyoverse.com/gacha_info/api/getGachaLog"),
        ("genshin", true) => Some("https://public-operation-hk4e.mihoyo.com/gacha_info/api/getGachaLog"),
        ("hsr", false) => Some("https://public-operation-hkrpg-sg.hoyoverse.com/common/gacha_record/api/getGachaLog"),
        ("hsr", true) => Some("https://public-operation-hkrpg.mihoyo.com/common/gacha_record/api/getGachaLog"),
        _ => None,
    }
}

/// Larger numeric id first compares by length, then digits.
fn id_gt(a: &str, b: &str) -> bool {
    a.len() > b.len() || (a.len() == b.len() && a > b)
}

/// Every record of the given banner types, newest first, stopping at ids
/// already imported (`since`: type → last id).
#[command]
pub async fn gacha_fetch_history(
    game: String,
    url: String,
    types: Vec<String>,
    since: Option<std::collections::HashMap<String, String>>,
    state: State<'_, AppState>,
) -> Result<FetchResult, ()> {
    let Some(api) = api_for(&game, &url) else { return Ok(FetchResult::Err { ok: false, error: "This game can't import its history yet".into() }) };
    let params = query_of(&url);
    if !params.iter().any(|(k, _)| k == "authkey") {
        return Ok(FetchResult::Err { ok: false, error: "That isn't a pull history link (it has no authkey)".into() });
    }
    // Keep the link's own parameters except the ones paging sets. Names
    // come in English, as the wikis and the standard-pool lists use them.
    let keep: Vec<(String, String)> = params
        .into_iter()
        .filter(|(k, _)| !matches!(k.as_str(), "gacha_type" | "page" | "size" | "end_id" | "begin_id" | "lang"))
        .chain(std::iter::once(("lang".to_string(), "en-us".to_string())))
        .collect();
    let since = since.unwrap_or_default();
    let client = get_http_client(&state);
    let mut records = Vec::new();
    let mut uid = String::new();
    for ty in &types {
        let stop = since.get(ty).cloned().unwrap_or_default();
        let mut end_id = "0".to_string();
        'pages: for page in 1..=500 {
            let mut q = keep.clone();
            q.push(("gacha_type".into(), ty.clone()));
            q.push(("page".into(), page.to_string()));
            q.push(("size".into(), "20".into()));
            q.push(("end_id".into(), end_id.clone()));
            let qs: String = q.iter().map(|(k, v)| format!("{}={}", urlencoding::encode(k), urlencoding::encode(v))).collect::<Vec<_>>().join("&");
            let resp = match client.get(format!("{api}?{qs}")).send().await {
                Ok(r) => r,
                Err(e) => return Ok(FetchResult::Err { ok: false, error: crate::net::describe_send_error(api, &e) }),
            };
            if !resp.status().is_success() {
                return Ok(FetchResult::Err { ok: false, error: crate::net::describe_http_failure("HTTP", resp).await });
            }
            let body: Value = match resp.json().await {
                Ok(v) => v,
                Err(e) => return Ok(FetchResult::Err { ok: false, error: e.to_string() }),
            };
            let code = body.get("retcode").and_then(|v| v.as_i64()).unwrap_or(-1);
            if code != 0 {
                let msg = body.get("message").and_then(|v| v.as_str()).unwrap_or("unknown error");
                let hint = if code == -101 { " — the link expired: open the pull history in the game again" } else { "" };
                return Ok(FetchResult::Err { ok: false, error: format!("{msg} ({code}){hint}") });
            }
            let list = body.pointer("/data/list").and_then(|v| v.as_array()).cloned().unwrap_or_default();
            if list.is_empty() {
                break;
            }
            for r in &list {
                let s = |k: &str| r.get(k).and_then(|v| v.as_str()).unwrap_or("").to_string();
                let id = s("id");
                if !stop.is_empty() && !id_gt(&id, &stop) {
                    break 'pages;
                }
                if uid.is_empty() {
                    uid = s("uid");
                }
                records.push(HistoryRecord {
                    kind: ty.clone(),
                    name: s("name"),
                    item: s("item_type"),
                    rank: s("rank_type").parse().unwrap_or(0),
                    time: s("time"),
                    id: id.clone(),
                });
                end_id = id;
            }
            if list.len() < 20 {
                break;
            }
            // The record API answers "visit too frequently" to quick paging.
            tokio::time::sleep(std::time::Duration::from_millis(350)).await;
        }
    }
    Ok(FetchResult::Ok { ok: true, records, uid })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_last_history_link_in_a_cache() {
        let cache = b"\x00junk https://example.com/a.png \x001/0/https://gs.hoyoverse.com/genshin/event/e20190909gacha-v3/index.html?authkey_ver=1&authkey=OLD&game_biz=hk4e_global#/log\x00\x00more https://public-operation-hk4e-sg.hoyoverse.com/gacha_info/api/getGachaLog?authkey_ver=1&authkey=NEW%2Bx&lang=en&gacha_type=301\x00";
        let link = last_history_link(cache).unwrap();
        assert!(link.contains("authkey=NEW%2Bx"));
        assert!(last_history_link(b"https://example.com/x?y=1").is_none());
    }

    #[test]
    fn reads_the_game_folder_from_its_log() {
        let dir = std::env::temp_dir().join(format!("omnio-gacha-{}", std::process::id()));
        let data = dir.join("Genshin Impact Game/GenshinImpact_Data");
        std::fs::create_dir_all(&data).unwrap();
        let shown = data.to_string_lossy().replace('\\', "/");
        let log = format!("[Subsystems] Discovering subsystems at path {shown}/UnitySubsystems\n");
        assert_eq!(data_dir_from_log(&log, &["GenshinImpact_Data"]).map(|p| p.to_string_lossy().replace('\\', "/")), Some(shown));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn keeps_link_parameters_decoded_and_compares_ids() {
        let q = query_of("https://x/y?authkey=a%2Bb%3D&lang=en#/log");
        assert_eq!(q, vec![("authkey".into(), "a+b=".into()), ("lang".into(), "en".into())]);
        assert!(id_gt("1700000000000000010", "1700000000000000009"));
        assert!(!id_gt("99", "100"));
    }
}

// -- Character data for roster pages ---------------------------------
//
// Elements, classes, skills, duplicate unlocks and lore come from
// community databases built from each game's files. `gacha_fetch_json`
// reads them, limited to those hosts; Arknights' tables are large, so
// `arknights_operator` downloads them once a week and answers one
// operator at a time.

const INFO_HOSTS: &[&str] = &["gi.yatta.moe", "sr.yatta.moe", "api.encore.moe", "api-v2.encore.moe"];
const INFO_UA: &str = concat!("Omnio/", env!("CARGO_PKG_VERSION"), " (personal library app)");

fn host_allowed(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else { return false };
    let host = rest.split(['/', '?', '#']).next().unwrap_or("");
    INFO_HOSTS.contains(&host) || host.ends_with(".fandom.com") || host.ends_with(".wiki.gg")
}

#[command]
pub async fn gacha_fetch_json(url: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if !host_allowed(&url) {
        return Ok(serde_json::json!({ "ok": false, "error": "Not a game data source" }));
    }
    let opts = crate::net::ProxyJsonOptions { method: reqwest::Method::GET, headers: vec![("User-Agent", INFO_UA), ("Accept", "application/json")], body: None, http_error_prefix: "HTTP" };
    Ok(match crate::net::proxy_json(&get_http_client(&state), &url, opts).await {
        Ok(v) => serde_json::json!({ "ok": true, "data": v }),
        Err(e) => serde_json::json!({ "ok": false, "error": e }),
    })
}

const AK_BASE: &str = "https://raw.githubusercontent.com/Kengxxiao/ArknightsGameData_YoStar/main/en_US/gamedata/excel/";
const AK_TABLES: &[&str] = &["character_table", "skill_table", "handbook_info_table", "uniequip_table", "handbook_team_table"];
const AK_MAX_AGE: std::time::Duration = std::time::Duration::from_secs(7 * 24 * 3600);

struct AkTables {
    chars: Value,
    skills: Value,
    handbook: Value,
    /// Branch names (subProfDict) and faction names, by id.
    equip: Value,
    teams: Value,
}

static AK: tokio::sync::Mutex<Option<std::sync::Arc<AkTables>>> = tokio::sync::Mutex::const_new(None);

/// A table from the cache, downloading it when missing or older than a week.
async fn ak_table(client: &reqwest::Client, name: &str) -> Result<Value, String> {
    let dir = crate::paths::get().data_dir.join("cache").join("arknights");
    let file = dir.join(format!("{name}.json"));
    let fresh = std::fs::metadata(&file).and_then(|m| m.modified()).ok()
        .and_then(|t| t.elapsed().ok())
        .is_some_and(|age| age < AK_MAX_AGE);
    if !fresh {
        let url = format!("{AK_BASE}{name}.json");
        match client.get(&url).header("User-Agent", INFO_UA).send().await {
            Ok(r) if r.status().is_success() => {
                if let Ok(bytes) = r.bytes().await {
                    let _ = tokio::fs::create_dir_all(&dir).await;
                    let _ = tokio::fs::write(&file, &bytes).await;
                }
            }
            Ok(r) if !file.exists() => return Err(crate::net::describe_http_failure("HTTP", r).await),
            Err(e) if !file.exists() => return Err(crate::net::describe_send_error(&url, &e)),
            // An old copy beats none when the download fails.
            _ => {}
        }
    }
    let bytes = tokio::fs::read(&file).await.map_err(|e| e.to_string())?;
    serde_json::from_slice(&bytes).map_err(|e| e.to_string())
}

/// One operator by name: its character entry, its skills and its archive.
#[command]
pub async fn arknights_operator(name: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let tables = {
        let mut guard = AK.lock().await;
        if guard.is_none() {
            let client = get_http_client(&state);
            let mut loaded = Vec::new();
            for t in AK_TABLES {
                match ak_table(&client, t).await {
                    Ok(v) => loaded.push(v),
                    Err(e) => return Ok(serde_json::json!({ "ok": false, "error": e })),
                }
            }
            let mut it = loaded.into_iter();
            let mut next = || it.next().unwrap_or(Value::Null);
            let (chars, skills, handbook, equip, teams) = (next(), next(), next(), next(), next());
            *guard = Some(std::sync::Arc::new(AkTables { chars, skills, handbook, equip, teams }));
        }
        guard.clone().expect("loaded above")
    };
    let wanted = name.trim().to_lowercase();
    let found = tables.chars.as_object().and_then(|m| {
        m.iter().find(|(id, c)| id.starts_with("char_") && c.get("name").and_then(|n| n.as_str()).is_some_and(|n| n.to_lowercase() == wanted))
    });
    let Some((id, ch)) = found else {
        return Ok(serde_json::json!({ "ok": false, "error": format!("No operator called \"{}\"", name.trim()) }));
    };
    let skills: Vec<Value> = ch.get("skills").and_then(|s| s.as_array()).map(|list| {
        list.iter()
            .filter_map(|s| s.get("skillId").and_then(|v| v.as_str()))
            .filter_map(|sid| tables.skills.get(sid).cloned().map(|mut v| { v["skillId"] = Value::String(sid.to_string()); v }))
            .collect()
    }).unwrap_or_default();
    let handbook = tables.handbook.pointer(&format!("/handbookDict/{id}")).cloned().unwrap_or(Value::Null);
    let branch = ch.get("subProfessionId").and_then(|v| v.as_str())
        .and_then(|sub| tables.equip.pointer(&format!("/subProfDict/{sub}/subProfessionName")))
        .cloned().unwrap_or(Value::Null);
    // Faction: the most specific of team, group and nation.
    let faction = ["teamId", "groupId", "nationId"].iter()
        .filter_map(|k| ch.get(*k).and_then(|v| v.as_str()))
        .find_map(|tid| tables.teams.pointer(&format!("/{tid}/powerName")).cloned())
        .unwrap_or(Value::Null);
    Ok(serde_json::json!({ "ok": true, "data": { "id": id, "char": ch, "skills": skills, "handbook": handbook, "branch": branch, "faction": faction } }))
}
