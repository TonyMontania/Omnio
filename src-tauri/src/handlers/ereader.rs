// E-reader databases, opened read-only:
//  - Kobo: `.kobo/KoboReader.sqlite` on the device. Books with their
//    reading status, percent read, time spent and highlights.
//  - KOReader: `settings/statistics.sqlite3`. Books with pages and time,
//    and the pages read each day, which become reading sessions.

use rusqlite::{Connection, OpenFlags};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use tauri::command;

fn open(path: &Path) -> Result<Connection, String> {
    Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX).map_err(|e| e.to_string())
}

fn text(r: &rusqlite::Row, i: usize) -> Option<String> {
    match r.get_ref(i).ok()? {
        rusqlite::types::ValueRef::Text(t) => Some(String::from_utf8_lossy(t).trim().to_string()).filter(|s| !s.is_empty()),
        rusqlite::types::ValueRef::Integer(n) => Some(n.to_string()),
        rusqlite::types::ValueRef::Real(f) => Some(f.to_string()),
        _ => None,
    }
}

fn number(r: &rusqlite::Row, i: usize) -> Option<f64> {
    match r.get_ref(i).ok()? {
        rusqlite::types::ValueRef::Integer(n) => Some(n as f64),
        rusqlite::types::ValueRef::Real(f) => Some(f),
        rusqlite::types::ValueRef::Text(t) => String::from_utf8_lossy(t).trim().parse().ok(),
        _ => None,
    }
}

/// The device drive or the database file itself both work.
fn kobo_db(path: &Path) -> PathBuf {
    if path.is_dir() { path.join(".kobo").join("KoboReader.sqlite") } else { path.to_path_buf() }
}

pub fn read_kobo(path: &Path) -> Result<Vec<Value>, String> {
    let file = kobo_db(path);
    if !file.is_file() {
        return Err("No KoboReader.sqlite here. Plug in the Kobo and pick its drive, or pick the .kobo/KoboReader.sqlite file.".into());
    }
    let db = open(&file)?;
    let mut highlights: HashMap<String, Vec<Value>> = HashMap::new();
    if let Ok(mut stmt) = db.prepare("SELECT VolumeID, Text, Annotation, DateCreated FROM Bookmark WHERE (Text IS NOT NULL AND TRIM(Text) <> '') OR (Annotation IS NOT NULL AND TRIM(Annotation) <> '') ORDER BY DateCreated") {
        if let Ok(rows) = stmt.query_map([], |r| Ok((text(r, 0), text(r, 1), text(r, 2), text(r, 3)))) {
            for (vol, t, note, date) in rows.flatten() {
                if let Some(v) = vol {
                    highlights.entry(v).or_default().push(json!({ "text": t.unwrap_or_default(), "note": note, "addedAt": date.map(|d| d.chars().take(10).collect::<String>()) }));
                }
            }
        }
    }
    let mut stmt = db
        .prepare(
            "SELECT ContentID, Title, Attribution, ReadStatus, ___PercentRead, TimeSpentReading, DateLastRead, ISBN, Publisher, Series, SeriesNumber
             FROM content WHERE ContentType = 6 AND Title IS NOT NULL",
        )
        .map_err(|e| format!("This Kobo database is not one Omnio can read: {e}"))?;
    let rows = stmt
        .query_map([], |r| {
            let id = text(r, 0).unwrap_or_default();
            Ok(json!({
                "id": id,
                "title": text(r, 1),
                "authors": text(r, 2).map(|a| a.split(" & ").map(str::trim).map(String::from).collect::<Vec<_>>()).unwrap_or_default(),
                // 0 unread, 1 reading, 2 finished.
                "readStatus": number(r, 3),
                "percent": number(r, 4),
                "seconds": number(r, 5),
                "lastRead": text(r, 6).map(|d| d.chars().take(10).collect::<String>()),
                "isbn": text(r, 7),
                "publisher": text(r, 8),
                "series": text(r, 9),
                "seriesIndex": text(r, 10),
            }))
        })
        .map_err(|e| e.to_string())?;
    Ok(rows
        .flatten()
        .map(|mut b| {
            let id = b["id"].as_str().unwrap_or_default().to_string();
            b["highlights"] = Value::Array(highlights.remove(&id).unwrap_or_default());
            b
        })
        .collect())
}

pub fn read_koreader(path: &Path) -> Result<Vec<Value>, String> {
    let file = if path.is_dir() { path.join("settings").join("statistics.sqlite3") } else { path.to_path_buf() };
    if !file.is_file() {
        return Err("No statistics.sqlite3 here. Pick KOReader's folder or its settings/statistics.sqlite3 file.".into());
    }
    let db = open(&file)?;
    // Pages read and seconds spent each day, per book.
    let mut days: HashMap<i64, Vec<Value>> = HashMap::new();
    if let Ok(mut stmt) = db.prepare(
        "SELECT id_book, date(start_time, 'unixepoch', 'localtime') AS day, COUNT(DISTINCT page), SUM(duration), MAX(page), MAX(total_pages)
         FROM page_stat_data GROUP BY id_book, day ORDER BY day",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| {
            Ok((r.get::<_, i64>(0)?, text(r, 1), number(r, 2), number(r, 3), number(r, 4), number(r, 5)))
        }) {
            for (book, day, pages, seconds, last, total) in rows.flatten() {
                days.entry(book).or_default().push(json!({ "date": day, "pages": pages, "seconds": seconds, "lastPage": last, "totalPages": total }));
            }
        }
    }
    let mut stmt = db
        .prepare("SELECT id, title, authors, pages, series, language, total_read_time, total_read_pages, last_open FROM book")
        .map_err(|e| format!("This KOReader statistics file is not one Omnio can read: {e}"))?;
    let rows = stmt
        .query_map([], |r| {
            let id: i64 = r.get(0)?;
            Ok((id, json!({
                "id": id.to_string(),
                "title": text(r, 1),
                "authors": text(r, 2).map(|a| a.split('\n').map(str::trim).filter(|s| !s.is_empty()).map(String::from).collect::<Vec<_>>()).unwrap_or_default(),
                "pages": number(r, 3),
                "series": text(r, 4),
                "language": text(r, 5),
                "seconds": number(r, 6),
                "pagesRead": number(r, 7),
                "lastOpen": number(r, 8),
            })))
        })
        .map_err(|e| e.to_string())?;
    Ok(rows
        .flatten()
        .map(|(id, mut b)| {
            b["days"] = Value::Array(days.remove(&id).unwrap_or_default());
            b
        })
        .collect())
}

#[command]
pub async fn ereader_read(kind: String, path: String) -> Result<Value, String> {
    let p = PathBuf::from(path.trim());
    tokio::task::spawn_blocking(move || match kind.as_str() {
        "kobo" => read_kobo(&p),
        "koreader" => read_koreader(&p),
        _ => Err("Unknown e-reader".into()),
    })
    .await
    .map_err(|e| e.to_string())?
    .map(Value::Array)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("omnio-ereader-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn reads_a_kobo_database() {
        let dir = temp("kobo");
        std::fs::create_dir_all(dir.join(".kobo")).unwrap();
        let db = Connection::open(dir.join(".kobo/KoboReader.sqlite")).unwrap();
        db.execute_batch(
            "CREATE TABLE content (ContentID TEXT, ContentType INTEGER, Title TEXT, Attribution TEXT, ReadStatus INTEGER, ___PercentRead INTEGER, TimeSpentReading INTEGER, DateLastRead TEXT, ISBN TEXT, Publisher TEXT, Series TEXT, SeriesNumber TEXT);
             CREATE TABLE Bookmark (VolumeID TEXT, Text TEXT, Annotation TEXT, DateCreated TEXT);
             INSERT INTO content VALUES ('b1', 6, 'Dune', 'Frank Herbert', 2, 100, 36000, '2024-05-01T20:00:00Z', '9780441013593', 'Ace', 'Dune', '1');
             INSERT INTO content VALUES ('b1!ch1', 9, 'Chapter 1', NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL);
             INSERT INTO Bookmark VALUES ('b1', 'Fear is the mind-killer.', 'Litany', '2024-04-02T10:00:00Z');
             INSERT INTO Bookmark VALUES ('b1', NULL, NULL, '2024-04-03T10:00:00Z');",
        )
        .unwrap();
        drop(db);
        let books = read_kobo(&dir).unwrap();
        assert_eq!(books.len(), 1);
        assert_eq!(books[0]["authors"], json!(["Frank Herbert"]));
        assert_eq!(books[0]["readStatus"], 2.0);
        assert_eq!(books[0]["seconds"], 36000.0);
        assert_eq!(books[0]["lastRead"], "2024-05-01");
        assert_eq!(books[0]["highlights"], json!([{ "text": "Fear is the mind-killer.", "note": "Litany", "addedAt": "2024-04-02" }]));
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn reads_koreader_statistics_by_day() {
        let dir = temp("koreader");
        std::fs::create_dir_all(dir.join("settings")).unwrap();
        let db = Connection::open(dir.join("settings/statistics.sqlite3")).unwrap();
        db.execute_batch(
            "CREATE TABLE book (id INTEGER PRIMARY KEY, title TEXT, authors TEXT, pages INTEGER, series TEXT, language TEXT, total_read_time INTEGER, total_read_pages INTEGER, last_open INTEGER);
             CREATE TABLE page_stat_data (id_book INTEGER, page INTEGER, start_time INTEGER, duration INTEGER, total_pages INTEGER);
             INSERT INTO book VALUES (1, 'Dune', 'Frank Herbert', 600, 'Dune #1', 'en', 5400, 90, 1714600000);
             INSERT INTO page_stat_data VALUES (1, 1, 1714550400, 60, 600);
             INSERT INTO page_stat_data VALUES (1, 2, 1714550460, 60, 600);
             INSERT INTO page_stat_data VALUES (1, 2, 1714550520, 30, 600);",
        )
        .unwrap();
        drop(db);
        let books = read_koreader(&dir).unwrap();
        assert_eq!(books[0]["title"], "Dune");
        assert_eq!(books[0]["pagesRead"], 90.0);
        let days = books[0]["days"].as_array().unwrap();
        assert_eq!(days.len(), 1);
        assert_eq!(days[0]["pages"], 2.0);
        assert_eq!(days[0]["seconds"], 150.0);
        assert_eq!(days[0]["lastPage"], 2.0);
        assert!(read_koreader(&dir.join("nope")).is_err());
        let _ = std::fs::remove_dir_all(dir);
    }
}
