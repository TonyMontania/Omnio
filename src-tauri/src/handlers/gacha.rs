// Gacha history import. HoYoverse games (Genshin Impact, Honkai: Star
// Rail, Zenless Zone Zero): opening the pull history in the game leaves a
// link with a temporary key (authkey, valid about a day) in the game's web
// cache; the same link reads the player's history from the game's record
// API, which keeps about six months. Wuthering Waves writes its link to the
// game's own log instead (see the section below). `gacha_find_history_url`
// digs the newest link out; `gacha_fetch_history` reads every banner.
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
    /// `dir`: the game folder the link came from, when the game was searched for.
    Ok { ok: bool, url: String, found: String, dir: String },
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
        "zzz" => Some(GameSpec {
            logs: &["miHoYo/ZenlessZoneZero/Player.log", "miHoYo/绝区零/Player.log"],
            data_dirs: &["ZenlessZoneZero_Data"],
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
pub async fn gacha_find_history_url(game: String, dir: Option<String>) -> FindResult {
    if game == "wuwa" {
        return tauri::async_runtime::spawn_blocking(move || wuwa::find(dir.as_deref()))
            .await
            .unwrap_or_else(|_| fail("Couldn't search for the game"));
    }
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
            FindResult::Ok { ok: true, url, found, dir: String::new() }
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
        ("zzz", false) => Some("https://public-operation-nap-sg.hoyoverse.com/common/gacha_record/api/getGachaLog"),
        ("zzz", true) => Some("https://public-operation-nap.mihoyo.com/common/gacha_record/api/getGachaLog"),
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
    let since = since.unwrap_or_default();
    let client = get_http_client(&state);
    if game == "wuwa" {
        return Ok(wuwa::fetch(&client, &url, &types, &since).await);
    }
    let Some(api) = api_for(&game, &url) else { return Ok(FetchResult::Err { ok: false, error: "This game can't import its history yet".into() }) };
    let params = query_of(&url);
    if !params.iter().any(|(k, _)| k == "authkey") {
        return Ok(FetchResult::Err { ok: false, error: "That isn't a pull history link (it has no authkey)".into() });
    }
    // Keep the link's own parameters except the ones paging sets. Names
    // come in English, as the wikis and the standard-pool lists use them.
    let keep: Vec<(String, String)> = params
        .into_iter()
        .filter(|(k, _)| !matches!(k.as_str(), "gacha_type" | "real_gacha_type" | "page" | "size" | "end_id" | "begin_id" | "lang"))
        .chain(std::iter::once(("lang".to_string(), "en-us".to_string())))
        .collect();
    // Zenless Zone Zero names the banner type differently.
    let type_param = if game == "zzz" { "real_gacha_type" } else { "gacha_type" };
    let mut records = Vec::new();
    let mut uid = String::new();
    for ty in &types {
        let stop = since.get(ty).cloned().unwrap_or_default();
        let mut end_id = "0".to_string();
        'pages: for page in 1..=500 {
            let mut q = keep.clone();
            q.push((type_param.into(), ty.clone()));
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

// -- Wuthering Waves ---------------------------------------------------
//
// Opening Convene History in the game writes a link to Client.log in the
// game folder. Since 3.4 the log is obfuscated byte by byte (even bytes
// XOR 0xEF, odd ones XOR 0xA5). The link carries the player, server and
// record ids the record API takes; each banner type is one request that
// returns the whole list, newest first, with no ids of its own: records get
// one from their time and order, so later imports know where they stopped.

mod wuwa {
    use super::{fail, id_gt, query_of, FetchResult, FindResult, HistoryRecord};
    use serde_json::{json, Value};
    use std::collections::HashMap;
    use std::path::{Path, PathBuf};
    use std::time::SystemTime;

    const LINK: &str = r#"https://aki-gm-resources(?:-oversea)?\.aki-game\.(?:com|net)/aki/gacha[^\x00-\x20"'<>\\]*"#;
    const API_GLOBAL: &str = "https://gmserver-api.aki-game2.net/gacha/record/query";
    const API_CN: &str = "https://gmserver-api.aki-game2.com/gacha/record/query";

    /// Where the launchers put the game, under each drive.
    const INSTALLS: &[&str] = &[
        "Wuthering Waves/Wuthering Waves Game",
        "Wuthering Waves Game",
        "Games/Wuthering Waves/Wuthering Waves Game",
        "Program Files/Wuthering Waves/Wuthering Waves Game",
        "Program Files (x86)/Wuthering Waves/Wuthering Waves Game",
        "SteamLibrary/steamapps/common/Wuthering Waves/Wuthering Waves Game",
        "SteamLibrary/steamapps/common/Wuthering Waves",
        "Program Files (x86)/Steam/steamapps/common/Wuthering Waves/Wuthering Waves Game",
        "Program Files (x86)/Steam/steamapps/common/Wuthering Waves",
    ];

    pub fn deobfuscate(bytes: &[u8]) -> Vec<u8> {
        bytes.iter().map(|&c| c ^ if c & 1 == 0 { 0xEF } else { 0xA5 }).collect()
    }

    /// The newest history link in a log, plain or obfuscated.
    pub fn last_link(bytes: &[u8]) -> Option<String> {
        let re = regex::bytes::Regex::new(LINK).ok()?;
        let last = |b: &[u8]| re.find_iter(b).last().map(|m| String::from_utf8_lossy(m.as_bytes()).into_owned());
        last(bytes).or_else(|| last(&deobfuscate(bytes)))
    }

    /// Folders that may hold the game: the one picked, the running game's,
    /// and the usual install places.
    fn roots(dir: Option<&str>) -> Vec<PathBuf> {
        let mut roots = Vec::new();
        if let Some(d) = dir.map(str::trim).filter(|d| !d.is_empty()) {
            roots.push(PathBuf::from(d));
        }
        #[cfg(not(target_os = "android"))]
        {
            use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};
            let mut sys = System::new();
            sys.refresh_processes_specifics(ProcessesToUpdate::All, true, ProcessRefreshKind::nothing().with_exe(UpdateKind::OnlyIfNotSet));
            for p in sys.processes().values() {
                let name = p.name().to_string_lossy().to_lowercase();
                if name.starts_with("client-win64-shipping") || name.starts_with("wuthering waves") {
                    if let Some(exe) = p.exe() {
                        roots.extend(exe.ancestors().skip(1).take(6).map(Path::to_path_buf));
                    }
                }
            }
        }
        if cfg!(windows) {
            for letter in b'C'..=b'Z' {
                let drive = PathBuf::from(format!("{}:/", letter as char));
                if !drive.exists() {
                    continue;
                }
                roots.extend(INSTALLS.iter().map(|s| drive.join(s)));
                if let Ok(rd) = std::fs::read_dir(drive.join("Program Files/Epic Games")) {
                    roots.extend(rd.flatten().map(|e| e.path()));
                }
            }
        }
        roots
    }

    /// Log folders under a root; a picked Logs folder counts as one.
    fn log_dirs(root: &Path) -> Vec<PathBuf> {
        let mut out: Vec<PathBuf> = ["Client/Saved/Logs", "Wuthering Waves Game/Client/Saved/Logs", "Saved/Logs"]
            .iter()
            .map(|s| root.join(s))
            .filter(|p| p.is_dir())
            .collect();
        if root.file_name().is_some_and(|n| n.eq_ignore_ascii_case("Logs")) && root.is_dir() {
            out.push(root.to_path_buf());
        }
        out
    }

    /// The game folder a log sits in (<game>/Client/Saved/Logs/Client.log).
    fn game_dir(log: &Path) -> PathBuf {
        let logs = log.parent().unwrap_or(log);
        logs.ancestors().nth(3).filter(|_| logs.ends_with("Client/Saved/Logs")).unwrap_or(logs).to_path_buf()
    }

    pub fn find(dir: Option<&str>) -> FindResult {
        let mut logs: Vec<(SystemTime, PathBuf)> = Vec::new();
        for root in roots(dir) {
            for d in log_dirs(&root) {
                let Ok(rd) = std::fs::read_dir(&d) else { continue };
                for e in rd.flatten() {
                    let p = e.path();
                    if !p.extension().is_some_and(|x| x.eq_ignore_ascii_case("log")) {
                        continue;
                    }
                    if let Ok(t) = e.metadata().and_then(|m| m.modified()) {
                        if !logs.iter().any(|(_, q)| q == &p) {
                            logs.push((t, p));
                        }
                    }
                }
            }
        }
        if logs.is_empty() {
            return fail("Couldn't find the game on this PC. Choose its folder, or paste the history link instead.");
        }
        logs.sort_by_key(|l| std::cmp::Reverse(l.0));
        for (t, log) in logs {
            let Ok(bytes) = std::fs::read(&log) else { continue };
            if let Some(url) = last_link(&bytes) {
                let found = t.duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis().to_string()).unwrap_or_default();
                return FindResult::Ok { ok: true, url, found, dir: game_dir(&log).to_string_lossy().into_owned() };
            }
        }
        fail("Open Convene History inside the game, then try again.")
    }

    /// "2025-01-02 03:04:05" and its place within that second → a sortable id.
    pub fn record_id(time: &str, seq: usize) -> String {
        let digits: String = time.chars().filter(char::is_ascii_digit).collect();
        format!("{digits:0<14}{seq:03}")
    }

    /// The API's list (newest first) as records, oldest first, each with its id.
    pub fn records_of(list: &[Value], kind: &str, stop: &str) -> Vec<HistoryRecord> {
        let mut out = Vec::new();
        let mut last_time = String::new();
        let mut seq = 0;
        for r in list.iter().rev() {
            let s = |k: &str| r.get(k).and_then(|v| v.as_str()).unwrap_or("").to_string();
            let time = s("time");
            let count = r.get("count").and_then(|v| v.as_u64()).unwrap_or(1).max(1);
            for _ in 0..count {
                seq = if time == last_time { seq + 1 } else { 0 };
                last_time = time.clone();
                let id = record_id(&time, seq);
                if !stop.is_empty() && !id_gt(&id, stop) {
                    continue;
                }
                out.push(HistoryRecord {
                    id,
                    kind: kind.to_string(),
                    name: s("name"),
                    item: s("resourceType"),
                    rank: r.get("qualityLevel").and_then(|v| v.as_u64()).unwrap_or(0) as u32,
                    time: time.clone(),
                });
            }
        }
        out
    }

    pub async fn fetch(client: &reqwest::Client, url: &str, types: &[String], since: &HashMap<String, String>) -> FetchResult {
        let params: HashMap<String, String> = query_of(url).into_iter().collect();
        let (Some(player), Some(record), Some(server)) = (params.get("player_id"), params.get("record_id"), params.get("svr_id")) else {
            return FetchResult::Err { ok: false, error: "That isn't a Convene History link".into() };
        };
        let global = url.contains("-oversea") || params.get("svr_area").is_some_and(|a| a == "global");
        let api = if global { API_GLOBAL } else { API_CN };
        let origin = url.split("/aki/").next().unwrap_or("https://aki-gm-resources-oversea.aki-game.net").to_string();
        let mut records = Vec::new();
        for (i, ty) in types.iter().enumerate() {
            if i > 0 {
                tokio::time::sleep(std::time::Duration::from_millis(300)).await;
            }
            let body = json!({
                "playerId": player,
                "cardPoolId": params.get("resources_id").cloned().unwrap_or_default(),
                "cardPoolType": ty.parse::<u32>().unwrap_or(1),
                "serverId": server,
                "languageCode": "en",
                "recordId": record,
            });
            let resp = match client.post(api).header("Origin", &origin).header("Referer", format!("{origin}/")).json(&body).send().await {
                Ok(r) => r,
                Err(e) => return FetchResult::Err { ok: false, error: crate::net::describe_send_error(api, &e) },
            };
            if !resp.status().is_success() {
                return FetchResult::Err { ok: false, error: crate::net::describe_http_failure("HTTP", resp).await };
            }
            let body: Value = match resp.json().await {
                Ok(v) => v,
                Err(e) => return FetchResult::Err { ok: false, error: e.to_string() },
            };
            let code = body.get("code").and_then(|v| v.as_i64()).unwrap_or(-1);
            if code != 0 {
                let msg = body.get("message").and_then(|v| v.as_str()).unwrap_or("unknown error");
                return FetchResult::Err { ok: false, error: format!("{msg} ({code}) — the link may have expired: open Convene History in the game again") };
            }
            let list = body.get("data").and_then(|v| v.as_array()).cloned().unwrap_or_default();
            records.extend(records_of(&list, ty, since.get(ty).map(String::as_str).unwrap_or("")));
        }
        FetchResult::Ok { ok: true, records, uid: player.clone() }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_wuthering_waves_link_in_a_plain_or_obfuscated_log() {
        let link = "https://aki-gm-resources-oversea.aki-game.net/aki/gacha/index.html#/record?svr_id=abc&player_id=123&lang=en&gacha_id=4&gacha_type=1&svr_area=global&record_id=xyz&resources_id=917";
        let log = format!("[2025.01.01] LogTemp: old https://aki-gm-resources-oversea.aki-game.net/aki/gacha/index.html#/record?player_id=1\n[2025.01.02] LogTemp: {link}\n");
        assert_eq!(wuwa::last_link(log.as_bytes()).as_deref(), Some(link));
        // How the game hides it: each mask flips the byte's parity, so odd
        // bytes take 0xEF (landing even) and even ones 0xA5 (landing odd).
        let hidden: Vec<u8> = log.bytes().map(|c| c ^ if c & 1 == 1 { 0xEF } else { 0xA5 }).collect();
        assert_eq!(wuwa::deobfuscate(&hidden), log.as_bytes());
        assert_eq!(wuwa::last_link(&hidden).as_deref(), Some(link));
        assert!(wuwa::last_link(b"nothing here").is_none());
    }

    #[test]
    fn numbers_wuthering_waves_records_by_time_and_order() {
        let list: Vec<Value> = serde_json::from_str(r#"[
            {"name":"Jiyan","qualityLevel":5,"resourceType":"Resonators","time":"2025-01-02 10:00:05","count":1},
            {"name":"Sword","qualityLevel":3,"resourceType":"Weapons","time":"2025-01-02 10:00:05","count":1},
            {"name":"Chixia","qualityLevel":4,"resourceType":"Resonators","time":"2025-01-01 09:00:00","count":1}
        ]"#).unwrap();
        let all = wuwa::records_of(&list, "1", "");
        assert_eq!(all.iter().map(|r| r.id.as_str()).collect::<Vec<_>>(), ["20250101090000000", "20250102100005000", "20250102100005001"]);
        assert_eq!(all[2].name, "Jiyan");
        let newer = wuwa::records_of(&list, "1", "20250101090000000");
        assert_eq!(newer.len(), 2);
    }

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

// api.ennead.cc: the current banners and events of the HoYoverse games.
// mad.altterisk.cc: Make Drama's characters and events.
const INFO_HOSTS: &[&str] = &["gi.yatta.moe", "sr.yatta.moe", "api.encore.moe", "api-v2.encore.moe", "api.ennead.cc", "enka.network", "mad.altterisk.cc"];
/// Enka.Network's name tables for Zenless Zone Zero profiles, and nothing else on that host.
const INFO_PREFIXES: &[&str] = &["https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/"];
const INFO_UA: &str = concat!("Omnio/", env!("CARGO_PKG_VERSION"), " (personal library app)");

/// "host/api.php?…" or "host/w/api.php?…" on a plain host name.
fn is_wiki_api(rest: &str) -> bool {
    let path = rest.split(['?', '#']).next().unwrap_or("");
    let Some((host, tail)) = path.split_once('/') else { return false };
    let host_ok = host.contains('.') && host.split('.').all(|l| !l.is_empty() && l.chars().all(|c| c.is_ascii_alphanumeric() || c == '-'));
    host_ok && (tail == "api.php" || tail == "w/api.php")
}

fn host_allowed(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else { return false };
    let host = rest.split(['/', '?', '#']).next().unwrap_or("");
    INFO_HOSTS.contains(&host)
        || host.ends_with(".fandom.com")
        || host.ends_with(".wiki.gg")
        // Any MediaWiki's API, for wikis the player adds themselves.
        || is_wiki_api(rest)
        || (INFO_PREFIXES.iter().any(|p| url.starts_with(p)) && !url.contains(".."))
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

// The YoStar mirror stopped in late 2025; this one follows each update.
const AK_BASE: &str = "https://raw.githubusercontent.com/ArknightsAssets/ArknightsGamedata/master/en/gamedata/excel/";
const AK_TABLES: &[&str] = &["character_table", "skill_table", "handbook_info_table", "uniequip_table", "handbook_team_table", "battle_equip_table"];
const AK_MAX_AGE: std::time::Duration = std::time::Duration::from_secs(7 * 24 * 3600);

struct AkTables {
    chars: Value,
    skills: Value,
    handbook: Value,
    /// Branch names (subProfDict) and faction names, by id.
    equip: Value,
    teams: Value,
    /// Each module's levels: stats and the trait or talent it changes.
    battle_equip: Value,
}

static AK: tokio::sync::Mutex<Option<std::sync::Arc<AkTables>>> = tokio::sync::Mutex::const_new(None);

/// A table from the cache, downloading it when missing or older than a week.
async fn ak_table(client: &reqwest::Client, name: &str) -> Result<Value, String> {
    let dir = crate::paths::get().cache_dir.join("arknights-en");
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

/// The game tables, loaded once per session.
async fn ak_tables(state: &State<'_, AppState>) -> Result<std::sync::Arc<AkTables>, String> {
    let mut guard = AK.lock().await;
    if guard.is_none() {
        let client = get_http_client(state);
        let mut loaded = Vec::new();
        for t in AK_TABLES {
            loaded.push(ak_table(&client, t).await?);
        }
        let mut it = loaded.into_iter();
        let mut next = || it.next().unwrap_or(Value::Null);
        let (chars, skills, handbook, equip, teams, battle_equip) = (next(), next(), next(), next(), next(), next());
        *guard = Some(std::sync::Arc::new(AkTables { chars, skills, handbook, equip, teams, battle_equip }));
    }
    Ok(guard.clone().expect("loaded above"))
}

/// Whether a character table entry is an operator you can have (not a
/// token, trap or story-only unit).
fn ak_is_operator(id: &str, c: &Value) -> bool {
    id.starts_with("char_") && !c.get("isNotObtainable").and_then(|v| v.as_bool()).unwrap_or(false)
}

/// Every operator: id, name, rarity (1–6) and class, for picking one by
/// name when several share it (the three Amiyas).
#[command]
pub async fn arknights_operators(state: State<'_, AppState>) -> Result<Value, ()> {
    let tables = match ak_tables(&state).await {
        Ok(t) => t,
        Err(e) => return Ok(serde_json::json!({ "ok": false, "error": e })),
    };
    let list: Vec<Value> = tables.chars.as_object().map(|m| {
        m.iter().filter(|(id, c)| ak_is_operator(id, c)).map(|(id, c)| {
            let rarity = c.get("rarity").and_then(|r| r.as_str()).and_then(|r| r.strip_prefix("TIER_")).and_then(|r| r.parse::<u8>().ok())
                .or_else(|| c.get("rarity").and_then(|r| r.as_u64()).map(|r| r as u8 + 1))
                .unwrap_or(0);
            serde_json::json!({ "id": id, "name": c.get("name"), "rarity": rarity, "profession": c.get("profession") })
        }).collect()
    }).unwrap_or_default();
    Ok(serde_json::json!({ "ok": true, "data": list }))
}

/// One operator by id or by name: its character entry, its skills and its archive.
#[command]
pub async fn arknights_operator(name: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let tables = match ak_tables(&state).await {
        Ok(t) => t,
        Err(e) => return Ok(serde_json::json!({ "ok": false, "error": e })),
    };
    let wanted = name.trim().to_lowercase();
    let found = tables.chars.as_object().and_then(|m| {
        m.get_key_value(name.trim()).filter(|(id, c)| ak_is_operator(id, c))
            .or_else(|| m.iter().find(|(id, c)| ak_is_operator(id, c) && c.get("name").and_then(|n| n.as_str()).is_some_and(|n| n.to_lowercase() == wanted)))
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
    let modules = ak_modules(&tables, id);
    Ok(serde_json::json!({ "ok": true, "data": { "id": id, "char": ch, "skills": skills, "handbook": handbook, "branch": branch, "faction": faction, "modules": modules } }))
}

/// The operator's modules, past the original badge every operator has:
/// each one's entry with its levels (stats and changes) alongside.
fn ak_modules(tables: &AkTables, id: &str) -> Vec<Value> {
    let ids = tables.equip.pointer(&format!("/charEquip/{id}")).and_then(|v| v.as_array()).cloned().unwrap_or_default();
    ids.iter()
        .filter_map(|e| e.as_str())
        .filter_map(|eid| tables.equip.pointer(&format!("/equipDict/{eid}")).map(|entry| (eid, entry)))
        .filter(|(_, entry)| entry.get("typeIcon").and_then(|v| v.as_str()) != Some("original"))
        .map(|(eid, entry)| {
            let mut m = entry.clone();
            m["phases"] = tables.battle_equip.pointer(&format!("/{eid}/phases")).cloned().unwrap_or(Value::Null);
            m
        })
        .collect()
}

#[cfg(test)]
mod wiki_api_host_tests {
    use super::host_allowed;

    #[test]
    fn any_mediawiki_api_is_allowed_but_nothing_else() {
        assert!(host_allowed("https://bluearchive.wiki/w/api.php?action=parse"));
        assert!(host_allowed("https://some.wiki.example.org/api.php?x=1"));
        assert!(!host_allowed("https://example.org/data.json"));
        assert!(!host_allowed("https://example.org/a/api.php"));
        assert!(!host_allowed("http://bluearchive.wiki/w/api.php"));
    }
}
