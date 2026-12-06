// GOG Galaxy 2 keeps every connected launcher's library (GOG, Steam,
// Epic, Xbox, PlayStation…) in one local SQLite file. It is opened
// read-only; nothing is sent anywhere.

use rusqlite::{Connection, OpenFlags};
use serde_json::{json, Value};
use std::collections::{BTreeMap, HashMap};
use std::path::PathBuf;
use tauri::command;

fn default_db() -> Option<PathBuf> {
    let base = std::env::var("ProgramData").ok()?;
    Some(PathBuf::from(base).join("GOG.com").join("Galaxy").join("storage").join("galaxy-2.0.db"))
}

/// Rows of a two-column query; a table missing in some Galaxy version
/// just yields nothing.
fn pairs(db: &Connection, sql: &str) -> Vec<(String, String)> {
    let Ok(mut stmt) = db.prepare(sql) else { return Vec::new() };
    let rows = stmt.query_map([], |r| {
        let a: String = r.get(0)?;
        let b: Value = match r.get_ref(1)? {
            rusqlite::types::ValueRef::Integer(n) => json!(n),
            rusqlite::types::ValueRef::Real(f) => json!(f),
            rusqlite::types::ValueRef::Text(t) => json!(String::from_utf8_lossy(t)),
            _ => Value::Null,
        };
        Ok((a, match b { Value::String(s) => s, Value::Null => String::new(), v => v.to_string() }))
    });
    match rows {
        Ok(it) => it.filter_map(Result::ok).collect(),
        Err(_) => Vec::new(),
    }
}

/// `piece` JSON values of one GamePieceType, by release key.
fn pieces(db: &Connection, kind: &str) -> HashMap<String, Value> {
    let sql = format!(
        "SELECT gp.releaseKey, gp.value FROM GamePieces gp JOIN GamePieceTypes t ON t.id = gp.gamePieceTypeId WHERE t.type = '{kind}'"
    );
    pairs(db, &sql)
        .into_iter()
        .filter_map(|(k, v)| serde_json::from_str::<Value>(&v).ok().map(|j| (k, j)))
        .collect()
}

fn read_library(path: &PathBuf) -> Result<Vec<Value>, String> {
    let db = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX)
        .map_err(|e| e.to_string())?;
    let owned: Vec<String> = pairs(&db, "SELECT releaseKey, '' FROM LibraryReleases").into_iter().map(|(k, _)| k).collect();
    if owned.is_empty() {
        return Err("empty".into());
    }
    let titles = pieces(&db, "title");
    let original = pieces(&db, "originalTitle");
    let meta = pieces(&db, "meta");
    let original_meta = pieces(&db, "originalMeta");
    let ratings = pieces(&db, "myRating");
    let groups = pieces(&db, "allGameReleases");
    let minutes: HashMap<String, f64> = pairs(&db, "SELECT releaseKey, minutesInGame FROM GameTimes")
        .into_iter()
        .filter_map(|(k, v)| v.parse::<f64>().ok().map(|m| (k, m)))
        .collect();
    let last_played: HashMap<String, String> =
        pairs(&db, "SELECT gameReleaseKey, lastPlayedDate FROM LastPlayedDates").into_iter().collect();
    let mut tags: HashMap<String, Vec<String>> = HashMap::new();
    for (k, tag) in pairs(&db, "SELECT releaseKey, tag FROM UserReleaseTags") {
        tags.entry(k).or_default().push(tag);
    }
    let dlc: std::collections::HashSet<String> = pairs(&db, "SELECT releaseKey, isDlc FROM ReleaseProperties")
        .into_iter()
        .filter(|(_, v)| v == "1")
        .map(|(k, _)| k)
        .collect();

    // One entry per game: Galaxy links the same game bought on several
    // stores through `allGameReleases`.
    let mut games: BTreeMap<String, Value> = BTreeMap::new();
    let mut seen: HashMap<String, String> = HashMap::new();
    for key in owned {
        if dlc.contains(&key) || seen.contains_key(&key) {
            continue;
        }
        let title = titles
            .get(&key)
            .and_then(|v| v["title"].as_str())
            .or_else(|| original.get(&key).and_then(|v| v["title"].as_str()))
            .unwrap_or_default()
            .trim()
            .to_string();
        if title.is_empty() {
            continue;
        }
        let group_key = groups
            .get(&key)
            .and_then(|g| g["releases"].as_array())
            .and_then(|rs| rs.iter().filter_map(|r| r.as_str()).min().map(String::from))
            .unwrap_or_else(|| key.clone());
        if let Some(existing) = games.get_mut(&group_key) {
            existing["releaseKeys"].as_array_mut().unwrap().push(json!(key));
            seen.insert(key, group_key);
            continue;
        }
        let m = meta.get(&key).or_else(|| original_meta.get(&key));
        games.insert(group_key.clone(), json!({
            "key": group_key,
            "title": title,
            "releaseKeys": [key.clone()],
            "releaseDate": m.and_then(|m| m["releaseDate"].as_i64()),
            "genres": m.and_then(|m| m["genres"].as_array()).cloned().unwrap_or_default(),
            "developers": m.and_then(|m| m["developers"].as_array()).cloned().unwrap_or_default(),
            "publishers": m.and_then(|m| m["publishers"].as_array()).cloned().unwrap_or_default(),
            "rating": ratings.get(&key).and_then(|r| r["myRating"].as_f64()),
            "minutes": 0,
            "lastPlayed": Value::Null,
            "tags": [],
        }));
        seen.insert(key, group_key);
    }
    // Play time, last played and tags add up across a game's releases.
    for (key, group) in &seen {
        let Some(g) = games.get_mut(group) else { continue };
        if let Some(m) = minutes.get(key) {
            g["minutes"] = json!(g["minutes"].as_f64().unwrap_or(0.0) + m);
        }
        if let Some(d) = last_played.get(key).filter(|d| !d.is_empty()) {
            if g["lastPlayed"].as_str().map_or(true, |cur| d.as_str() > cur) {
                g["lastPlayed"] = json!(d);
            }
        }
        if let Some(ts) = tags.get(key) {
            let list = g["tags"].as_array_mut().unwrap();
            for t in ts {
                if !list.iter().any(|x| x.as_str() == Some(t)) {
                    list.push(json!(t));
                }
            }
        }
    }
    Ok(games.into_values().collect())
}

/// `{ ok, data: { games, path } }`; errors: "not-found", "empty", or SQLite's message.
#[command]
pub async fn gog_galaxy_library(path: Option<String>) -> Result<Value, ()> {
    let path = match path.filter(|p| !p.trim().is_empty()) {
        Some(p) => PathBuf::from(p.trim()),
        None => match default_db() {
            Some(p) => p,
            None => return Ok(json!({ "ok": false, "error": "not-found" })),
        },
    };
    if !path.is_file() {
        return Ok(json!({ "ok": false, "error": "not-found", "path": path.to_string_lossy() }));
    }
    let shown = path.to_string_lossy().to_string();
    match tokio::task::spawn_blocking(move || read_library(&path)).await {
        Ok(Ok(games)) => Ok(json!({ "ok": true, "data": { "games": games, "path": shown } })),
        Ok(Err(e)) => Ok(json!({ "ok": false, "error": e })),
        Err(e) => Ok(json!({ "ok": false, "error": e.to_string() })),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn merges_releases_of_the_same_game() {
        let dir = std::env::temp_dir().join(format!("omnio-galaxy-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("galaxy-2.0.db");
        let _ = std::fs::remove_file(&path);
        let db = Connection::open(&path).unwrap();
        db.execute_batch(r#"
            CREATE TABLE LibraryReleases (releaseKey TEXT, userId INTEGER);
            CREATE TABLE GamePieceTypes (id INTEGER, type TEXT);
            CREATE TABLE GamePieces (releaseKey TEXT, gamePieceTypeId INTEGER, value TEXT);
            CREATE TABLE GameTimes (releaseKey TEXT, minutesInGame INTEGER);
            CREATE TABLE ReleaseProperties (releaseKey TEXT, isDlc INTEGER);
            INSERT INTO LibraryReleases VALUES ('gog_1', 1), ('steam_2', 1), ('gog_3', 1);
            INSERT INTO GamePieceTypes VALUES (1, 'title'), (2, 'allGameReleases'), (3, 'myRating');
            INSERT INTO GamePieces VALUES
              ('gog_1', 1, '{"title":"The Witcher 3"}'), ('steam_2', 1, '{"title":"The Witcher 3"}'),
              ('gog_1', 2, '{"releases":["gog_1","steam_2"]}'), ('steam_2', 2, '{"releases":["gog_1","steam_2"]}'),
              ('gog_1', 3, '{"myRating":4}'), ('gog_3', 1, '{"title":"Some DLC"}');
            INSERT INTO GameTimes VALUES ('gog_1', 60), ('steam_2', 30);
            INSERT INTO ReleaseProperties VALUES ('gog_3', 1);
        "#).unwrap();
        drop(db);
        let games = read_library(&path).unwrap();
        assert_eq!(games.len(), 1);
        assert_eq!(games[0]["title"], "The Witcher 3");
        assert_eq!(games[0]["minutes"].as_f64(), Some(90.0));
        assert_eq!(games[0]["rating"].as_f64(), Some(4.0));
        assert_eq!(games[0]["releaseKeys"].as_array().unwrap().len(), 2);
        let _ = std::fs::remove_dir_all(&dir);
    }
}
