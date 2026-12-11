// Calibre keeps its library in a folder with a `metadata.db` SQLite file
// and one folder per book holding its files and `cover.jpg`. The database
// is opened read-only; nothing is written and nothing leaves the PC.

use rusqlite::{Connection, OpenFlags};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::path::Path;
use tauri::command;

/// Two-column rows (book id, text); a table missing in some Calibre
/// version just yields nothing.
fn by_book(db: &Connection, sql: &str) -> HashMap<i64, Vec<String>> {
    let mut out: HashMap<i64, Vec<String>> = HashMap::new();
    let Ok(mut stmt) = db.prepare(sql) else { return out };
    let rows = stmt.query_map([], |r| {
        let id: i64 = r.get(0)?;
        let v = match r.get_ref(1)? {
            rusqlite::types::ValueRef::Integer(n) => n.to_string(),
            rusqlite::types::ValueRef::Real(f) => f.to_string(),
            rusqlite::types::ValueRef::Text(t) => String::from_utf8_lossy(t).into_owned(),
            _ => String::new(),
        };
        Ok((id, v))
    });
    if let Ok(rows) = rows {
        for (id, v) in rows.flatten() {
            if !v.is_empty() {
                out.entry(id).or_default().push(v);
            }
        }
    }
    out
}

fn first(map: &HashMap<i64, Vec<String>>, id: i64) -> Option<String> {
    map.get(&id).and_then(|v| v.first().cloned())
}

/// A custom column by its lookup name ("pages", "read"…), if the user has one.
fn custom(db: &Connection, labels: &[&str], kinds: &[&str]) -> HashMap<i64, Vec<String>> {
    let Ok(mut stmt) = db.prepare("SELECT id, label, datatype FROM custom_columns") else { return HashMap::new() };
    let cols: Vec<(i64, String, String)> = match stmt.query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?))) {
        Ok(rows) => rows.flatten().collect(),
        Err(_) => return HashMap::new(),
    };
    let Some((id, _, _)) = cols.into_iter().find(|(_, l, k)| labels.contains(&l.to_lowercase().as_str()) && kinds.contains(&k.as_str())) else {
        return HashMap::new();
    };
    by_book(db, &format!("SELECT book, value FROM custom_column_{id}"))
}

pub fn read_library(folder: &Path) -> Result<Vec<Value>, String> {
    let file = folder.join("metadata.db");
    if !file.is_file() {
        return Err("This folder has no metadata.db. Pick the folder of your Calibre library (the one Calibre shows under Library).".into());
    }
    let db = Connection::open_with_flags(&file, OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX)
        .map_err(|e| e.to_string())?;

    let authors = by_book(&db, "SELECT l.book, a.name FROM books_authors_link l JOIN authors a ON a.id = l.author ORDER BY l.id");
    let series = by_book(&db, "SELECT l.book, s.name FROM books_series_link l JOIN series s ON s.id = l.series");
    let publishers = by_book(&db, "SELECT l.book, p.name FROM books_publishers_link l JOIN publishers p ON p.id = l.publisher");
    let tags = by_book(&db, "SELECT l.book, t.name FROM books_tags_link l JOIN tags t ON t.id = l.tag");
    let ratings = by_book(&db, "SELECT l.book, r.rating FROM books_ratings_link l JOIN ratings r ON r.id = l.rating");
    let comments = by_book(&db, "SELECT book, text FROM comments");
    let isbns = by_book(&db, "SELECT book, val FROM identifiers WHERE type = 'isbn'");
    let formats = by_book(&db, "SELECT book, format FROM data");
    let languages = by_book(&db, "SELECT l.book, g.lang_code FROM books_languages_link l JOIN languages g ON g.id = l.lang_code ORDER BY l.item_order");
    let pages = custom(&db, &["pages", "paginas", "páginas"], &["int", "float"]);
    let read = custom(&db, &["read", "leido", "leído"], &["bool"]);

    let mut stmt = db
        .prepare("SELECT id, title, pubdate, path, has_cover, series_index, timestamp FROM books ORDER BY sort")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            Ok((
                r.get::<_, i64>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, Option<String>>(2)?,
                r.get::<_, String>(3)?,
                r.get::<_, Option<bool>>(4)?,
                r.get::<_, Option<f64>>(5)?,
                r.get::<_, Option<String>>(6)?,
            ))
        })
        .map_err(|e| e.to_string())?;

    let mut out = Vec::new();
    for (id, title, pubdate, path, has_cover, index, added) in rows.flatten() {
        // Calibre writes 0101-01-01 when the date is unknown.
        let year = pubdate.as_deref().and_then(|d| d.get(0..4)).filter(|y| y.parse::<u32>().map(|n| n > 1000).unwrap_or(false));
        let cover = folder.join(&path).join("cover.jpg");
        let series_name = first(&series, id);
        out.push(json!({
            "id": id,
            "title": title,
            "authors": authors.get(&id).cloned().unwrap_or_default(),
            "year": year,
            "publisher": first(&publishers, id),
            "series": series_name,
            "seriesIndex": series_name.as_ref().and(index),
            "tags": tags.get(&id).cloned().unwrap_or_default(),
            // Calibre stores stars as 0–10.
            "rating": first(&ratings, id).and_then(|r| r.parse::<f64>().ok()).filter(|r| *r > 0.0).map(|r| r / 2.0),
            "description": first(&comments, id),
            "isbn": first(&isbns, id),
            "formats": formats.get(&id).cloned().unwrap_or_default(),
            "language": first(&languages, id),
            "pages": first(&pages, id),
            "read": first(&read, id).map(|v| v == "1" || v == "true"),
            "cover": (has_cover.unwrap_or(false) && cover.is_file()).then(|| cover.to_string_lossy().into_owned()),
            "added": added.as_deref().and_then(|d| d.get(0..10)).map(str::to_string),
        }));
    }
    Ok(out)
}

#[command]
pub async fn calibre_library(folder: String) -> Result<Value, String> {
    let path = std::path::PathBuf::from(folder.trim());
    tokio::task::spawn_blocking(move || read_library(&path)).await.map_err(|e| e.to_string())?.map(Value::Array)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_calibre_library() {
        let dir = std::env::temp_dir().join(format!("omnio-calibre-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("Brandon Sanderson/The Way of Kings (1)")).unwrap();
        std::fs::write(dir.join("Brandon Sanderson/The Way of Kings (1)/cover.jpg"), b"jpg").unwrap();
        let db = Connection::open(dir.join("metadata.db")).unwrap();
        db.execute_batch(
            "CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT, sort TEXT, pubdate TEXT, path TEXT, has_cover BOOL, series_index REAL, timestamp TEXT);
             CREATE TABLE authors (id INTEGER PRIMARY KEY, name TEXT);
             CREATE TABLE books_authors_link (id INTEGER PRIMARY KEY, book INTEGER, author INTEGER);
             CREATE TABLE series (id INTEGER PRIMARY KEY, name TEXT);
             CREATE TABLE books_series_link (id INTEGER PRIMARY KEY, book INTEGER, series INTEGER);
             CREATE TABLE ratings (id INTEGER PRIMARY KEY, rating INTEGER);
             CREATE TABLE books_ratings_link (id INTEGER PRIMARY KEY, book INTEGER, rating INTEGER);
             CREATE TABLE identifiers (id INTEGER PRIMARY KEY, book INTEGER, type TEXT, val TEXT);
             CREATE TABLE data (id INTEGER PRIMARY KEY, book INTEGER, format TEXT, name TEXT);
             CREATE TABLE custom_columns (id INTEGER PRIMARY KEY, label TEXT, datatype TEXT);
             CREATE TABLE custom_column_1 (id INTEGER PRIMARY KEY, book INTEGER, value INTEGER);
             INSERT INTO books VALUES (1, 'The Way of Kings', 'Way of Kings, The', '2010-08-31 00:00:00+00:00', 'Brandon Sanderson/The Way of Kings (1)', 1, 1.0, '2023-04-05 10:00:00+00:00');
             INSERT INTO books VALUES (2, 'Notes', 'Notes', '0101-01-01 00:00:00+00:00', 'Unknown/Notes (2)', 0, 1.0, NULL);
             INSERT INTO authors VALUES (1, 'Brandon Sanderson');
             INSERT INTO books_authors_link VALUES (1, 1, 1);
             INSERT INTO series VALUES (1, 'The Stormlight Archive');
             INSERT INTO books_series_link VALUES (1, 1, 1);
             INSERT INTO ratings VALUES (1, 8);
             INSERT INTO books_ratings_link VALUES (1, 1, 1);
             INSERT INTO identifiers VALUES (1, 1, 'isbn', '9780765326355');
             INSERT INTO data VALUES (1, 1, 'EPUB', 'The Way of Kings');
             INSERT INTO custom_columns VALUES (1, 'pages', 'int');
             INSERT INTO custom_column_1 VALUES (1, 1, 1007);",
        )
        .unwrap();
        drop(db);
        let books = read_library(&dir).unwrap();
        assert_eq!(books.len(), 2);
        let b = books.iter().find(|b| b["id"] == 1).unwrap();
        assert_eq!(b["authors"], json!(["Brandon Sanderson"]));
        assert_eq!(b["year"], "2010");
        assert_eq!(b["series"], "The Stormlight Archive");
        assert_eq!(b["seriesIndex"], 1.0);
        assert_eq!(b["rating"], 4.0);
        assert_eq!(b["isbn"], "9780765326355");
        assert_eq!(b["formats"], json!(["EPUB"]));
        assert_eq!(b["pages"], "1007");
        assert_eq!(b["added"], "2023-04-05");
        assert!(b["cover"].as_str().unwrap().ends_with("cover.jpg"));
        let n = books.iter().find(|b| b["id"] == 2).unwrap();
        assert_eq!(n["year"], Value::Null);
        assert_eq!(n["seriesIndex"], Value::Null);
        assert_eq!(n["cover"], Value::Null);
        assert!(read_library(&dir.join("nowhere")).is_err());
        let _ = std::fs::remove_dir_all(dir);
    }
}
