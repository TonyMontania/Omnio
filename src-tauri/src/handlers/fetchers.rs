// External metadata fetchers — Rust port of
// `electron/handlers/fetchers.ts`. 17 sources, 28 commands. One region
// per source (SteamGridDB, Jikan, Kitsu, MangaDex, ComicVine,
// MusicBrainz, VGMdb, IGDB, TMDb, AniList, Steam, OpenLibrary, VNDB,
// Discogs, lrclib, AniDB, PCGamingWiki).
//
// Structure mirrors the TS 1:1 — same URLs, same headers, same
// pagination caps, same soft-error detection. Every command returns
// `Result<Value, ()>` where the inner Value is the shared envelope
// (`{ ok: true, data }` or `{ ok: false, error }`) the renderer
// already pattern-matches on.
//
// Every JSON fetch goes through `net::proxy_json`; caching for search-
// shaped calls goes through `net::cached_search`; rate-limited
// endpoints (MusicBrainz, AniDB) go through the dedicated throttlers
// in net.rs.

#![allow(non_snake_case)]  // command args match renderer-side names (categoryId, dataUrl, etc.)

use crate::net::{cached_search, describe_http_failure, describe_send_error, get_http_client, proxy_json, ProxyJsonOptions, anidb_throttle, mb_throttle};
use crate::state::AppState;

use reqwest::Method;
use serde_json::{json, Value};
use std::sync::LazyLock as Lazy;
use std::time::{Duration, Instant};
use tauri::{command, State};
use tokio::sync::Mutex as AsyncMutex;

// -- Envelope helpers ------------------------------------------------
//
// Same shape the TS returns: { ok: true, data } | { ok: false, error }.
// Kept generic (`Value`) because every fetcher's success shape is API-
// specific — the renderer already walks the payload manually.

fn ok(data: Value) -> Value {
    json!({ "ok": true, "data": data })
}

fn err(msg: impl Into<String>) -> Value {
    json!({ "ok": false, "error": msg.into() })
}

// URL-encoding — reqwest doesn't ship a public helper, so we hand-roll
// one matching JavaScript's `encodeURIComponent`. Same char set: keep
// A-Z a-z 0-9 - _ . ! ~ * ' ( ), percent-encode everything else.
fn url_encode(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9'
            | b'-' | b'_' | b'.' | b'!' | b'~' | b'*' | b'\'' | b'(' | b')' => out.push(b as char),
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

// URLSearchParams-style querystring builder for readability.
fn qs(pairs: &[(&str, &str)]) -> String {
    let mut out = String::new();
    for (i, (k, v)) in pairs.iter().enumerate() {
        if i > 0 { out.push('&'); }
        out.push_str(&url_encode(k));
        out.push('=');
        out.push_str(&url_encode(v));
    }
    out
}

// Shared User-Agent used by every free / no-key public API that just
// asks for one. Matches the TS constants.
const OMNIO_UA: &str = "Omnio/0.5.0 ( https://github.com/TonyMontania/Omnio )";

// ===================================================================
// SteamGridDB
// ===================================================================
const SGDB_BASE: &str = "https://www.steamgriddb.com/api/v2";

#[command]
pub async fn sgdb_search(apiKey: String, term: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if apiKey.is_empty() || term.trim().is_empty() {
        return Ok(err("Missing API key or search term"));
    }
    let client = get_http_client(&state);
    let url = format!("{SGDB_BASE}/search/autocomplete/{}", url_encode(&term));
    let auth = format!("Bearer {apiKey}");
    let opts = ProxyJsonOptions {
        method: Method::GET,
        headers: vec![("Authorization", &auth)],
        body: None,
        http_error_prefix: "HTTP",
    };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => Ok(ok(v.get("data").cloned().unwrap_or(json!([])))),
        Err(e) => Ok(err(e)),
    }
}

#[command]
pub async fn sgdb_assets(
    apiKey: String,
    kind: String,  // 'grids' | 'heroes' | 'logos'
    gameId: Value,  // number or string
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    let game_id = match &gameId {
        Value::Number(n) => n.to_string(),
        Value::String(s) => s.clone(),
        _ => return Ok(err("Missing API key or game id")),
    };
    if apiKey.is_empty() || game_id.is_empty() {
        return Ok(err("Missing API key or game id"));
    }
    let client = get_http_client(&state);
    let auth = format!("Bearer {apiKey}");
    // SteamGridDB hands out 50 per page; up to four pages gives a wide pick
    // without a long wait on games with thousands of uploads.
    const PAGE: usize = 50;
    let mut all: Vec<Value> = Vec::new();
    for page in 0..4 {
        let url = format!("{SGDB_BASE}/{kind}/game/{game_id}?limit={PAGE}&page={page}");
        let opts = ProxyJsonOptions {
            method: Method::GET,
            headers: vec![("Authorization", &auth)],
            body: None,
            http_error_prefix: "HTTP",
        };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => {
                let items = v.get("data").and_then(|d| d.as_array()).cloned().unwrap_or_default();
                let n = items.len();
                all.extend(items);
                if n < PAGE { break; }
            }
            // A later page failing still leaves the first ones to show.
            Err(e) if all.is_empty() => return Ok(err(e)),
            Err(_) => break,
        }
    }
    Ok(ok(Value::Array(all)))
}

// ===================================================================
// Jikan v4 — unofficial MyAnimeList proxy with retries on 5xx / 429.
// ===================================================================
#[command]
pub async fn jikan_search(term: String, kind: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let source = format!("jikan:{kind}");
    let key = term.clone();
    let result = cached_search(&state, &source, &key, || async {
        let url = format!(
            "https://api.jikan.moe/v4/{kind}?q={}&limit=12&sfw=false",
            url_encode(term.trim())
        );
        let client = get_http_client(&state);
        let mut last_error = String::from("Search failed");
        for attempt in 0..3usize {
            match client.get(&url).send().await {
                Ok(resp) => {
                    let status = resp.status().as_u16();
                    if resp.status().is_success() {
                        match resp.bytes().await {
                            Ok(body) => match serde_json::from_slice::<Value>(&body) {
                                Ok(json) => {
                                    let data = json.get("data").cloned().unwrap_or(json!([]));
                                    return ok(data);
                                }
                                Err(e) => last_error = format!("bad JSON: {e}"),
                            },
                            Err(e) => last_error = e.to_string(),
                        }
                    } else {
                        let hint = match status {
                            504 => " — MAL upstream timed out, retry in a moment",
                            429 => " — Jikan rate limit hit (3/sec, 60/min). Wait a few seconds and retry.",
                            _ => "",
                        };
                        last_error = format!("HTTP {status}{hint}");
                        let retriable = matches!(status, 504 | 502 | 503 | 429 | 408);
                        if !retriable { return err(last_error); }
                    }
                }
                Err(e) => last_error = e.to_string(),
            }
            if attempt < 2 {
                let wait_ms = if last_error.contains("429") {
                    3000 * (attempt as u64 + 1)
                } else {
                    800 * (attempt as u64 + 1)
                };
                tokio::time::sleep(Duration::from_millis(wait_ms)).await;
            }
        }
        err(last_error)
    })
    .await;
    Ok(result)
}

// ===================================================================
// Kitsu — free, no-key anime/manga fallback (JSON:API).
// ===================================================================
const KITSU_BASE: &str = "https://kitsu.io/api/edge";

#[command]
pub async fn kitsu_search(term: String, kind: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let source = format!("kitsu:{kind}");
    let key = term.clone();
    let result = cached_search(&state, &source, &key, || async {
        let query = qs(&[
            ("filter[text]", term.trim()),
            ("page[limit]", "20"),
        ]);
        let url = format!("{KITSU_BASE}/{kind}?{query}");
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions {
            method: Method::GET,
            headers: vec![("Accept", "application/vnd.api+json")],
            body: None,
            http_error_prefix: "HTTP",
        };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => {
                // Soft error: `{ errors: [{ title, detail }] }`
                if let Some(errs) = v.get("errors").and_then(|e| e.as_array()) {
                    if let Some(first) = errs.first() {
                        let msg = first
                            .get("detail").and_then(|d| d.as_str())
                            .or_else(|| first.get("title").and_then(|d| d.as_str()))
                            .unwrap_or("Kitsu error");
                        return err(msg);
                    }
                }
                ok(v.get("data").cloned().unwrap_or(json!([])))
            }
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

// ===================================================================
// Bangumi (bgm.tv) — no key. The deepest catalogue for donghua and
// Chinese animation, manhua and novels; names are Japanese / Chinese.
// ===================================================================
const BANGUMI_BASE: &str = "https://api.bgm.tv/v0";

/// Subjects matching a name: `kind` "anime" searches animation, anything
/// else searches books (manga, manhua, novels).
#[command]
pub async fn bangumi_search(term: String, kind: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let term = term.trim().to_string();
    if term.is_empty() { return Ok(err("Missing search term")); }
    let subject_type = if kind == "anime" { 2 } else { 1 };
    let source = format!("bangumi:{subject_type}");
    let key = term.clone();
    let result = cached_search(&state, &source, &key, || async {
        let client = get_http_client(&state);
        let body = json!({ "keyword": term, "sort": "match", "filter": { "type": [subject_type], "nsfw": false } });
        let opts = ProxyJsonOptions {
            method: Method::POST,
            headers: vec![("User-Agent", OMNIO_UA), ("Content-Type", "application/json")],
            body: Some(body.to_string()),
            http_error_prefix: "Bangumi",
        };
        match proxy_json(&client, &format!("{BANGUMI_BASE}/search/subjects?limit=40"), opts).await {
            Ok(v) => ok(v.get("data").cloned().unwrap_or(json!([]))),
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

// ===================================================================
// Shikimori — no key; its GraphQL API wants a User-Agent naming the app.
// Ids are MyAnimeList's.
// ===================================================================
const SHIKIMORI_BASE: &str = "https://shikimori.io";

#[command]
pub async fn shikimori_search(term: String, kind: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let term = term.trim().to_string();
    if term.is_empty() { return Ok(err("Missing search term")); }
    let anime = kind == "anime";
    let source = if anime { "shikimori:anime" } else { "shikimori:manga" };
    let key = term.clone();
    let result = cached_search(&state, source, &key, || async {
        let client = get_http_client(&state);
        let query = if anime {
            "query($s:String){animes(search:$s,limit:40){id name russian english japanese synonyms kind episodes status duration airedOn{date} releasedOn{date} genres{name} studios{name} poster{originalUrl} url}}"
        } else {
            "query($s:String){mangas(search:$s,limit:40){id name russian english japanese synonyms kind volumes chapters status airedOn{date} releasedOn{date} genres{name} publishers{name} poster{originalUrl} url personRoles{rolesEn person{name}}}}"
        };
        let body = json!({ "query": query, "variables": { "s": term } });
        let opts = ProxyJsonOptions {
            method: Method::POST,
            headers: vec![("User-Agent", OMNIO_UA), ("Content-Type", "application/json"), ("Accept", "application/json")],
            body: Some(body.to_string()),
            http_error_prefix: "Shikimori",
        };
        match proxy_json(&client, &format!("{SHIKIMORI_BASE}/api/graphql"), opts).await {
            Ok(v) => {
                if let Some(msg) = v.pointer("/errors/0/message").and_then(|m| m.as_str()) { return err(msg); }
                let list = v.pointer(if anime { "/data/animes" } else { "/data/mangas" }).cloned().unwrap_or(json!([]));
                ok(list)
            }
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

// ===================================================================
// MangaDex — no key. `includes[]` joins cover_art/author/artist so one
// search returns everything needed to build a patch.
// ===================================================================
const MD_BASE: &str = "https://api.mangadex.org";

fn md_soft_error(v: &Value) -> Option<String> {
    if v.get("result").and_then(|r| r.as_str()) == Some("error") {
        let msg = v
            .get("errors").and_then(|a| a.as_array())
            .and_then(|arr| arr.first())
            .and_then(|e| e.get("detail")).and_then(|d| d.as_str())
            .unwrap_or("MangaDex returned an error");
        return Some(msg.to_string());
    }
    None
}

#[command]
pub async fn mangadex_search(term: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let key = term.clone();
    let result = cached_search(&state, "mangadex", &key, || async {
        // The query needs multiple `includes[]=X` — qs() can't help because
        // its keys are unique. Build the tail manually.
        let mut query = qs(&[("title", term.trim()), ("limit", "40"), ("order[relevance]", "desc")]);
        for inc in ["cover_art", "author", "artist"] {
            query.push_str("&includes%5B%5D=");
            query.push_str(&url_encode(inc));
        }
        let url = format!("{MD_BASE}/manga?{query}");
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions {
            method: Method::GET,
            headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")],
            body: None,
            http_error_prefix: "HTTP",
        };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => {
                if let Some(msg) = md_soft_error(&v) { return err(msg); }
                ok(v.get("data").cloned().unwrap_or(json!([])))
            }
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

#[command]
pub async fn mangadex_covers(mangaId: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if mangaId.is_empty() { return Ok(err("Missing manga id")); }
    let mut query = qs(&[("limit", "100"), ("order[volume]", "asc")]);
    query.push_str("&manga%5B%5D=");
    query.push_str(&url_encode(&mangaId));
    let url = format!("{MD_BASE}/cover?{query}");
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::GET,
        headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")],
        body: None,
        http_error_prefix: "HTTP",
    };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => {
            if let Some(msg) = md_soft_error(&v) { return Ok(err(msg)); }
            Ok(ok(v.get("data").cloned().unwrap_or(json!([]))))
        }
        Err(e) => Ok(err(e)),
    }
}

// ===================================================================
// ComicVine (GameSpot). Free API key. "Volume" = series.
// ===================================================================
const CV_BASE: &str = "https://comicvine.gamespot.com/api";

fn cv_soft_error(v: &Value) -> Option<String> {
    let e = v.get("error").and_then(|x| x.as_str())?;
    (e != "OK").then(|| e.to_string())
}

#[command]
pub async fn comicvine_search(apiKey: String, term: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if apiKey.is_empty() || term.trim().is_empty() {
        return Ok(err("Missing API key or search term"));
    }
    let key = term.clone();
    let result = cached_search(&state, "comicvine", &key, || async {
        let url = format!(
            "{CV_BASE}/search/?api_key={}&format=json&resources=volume&query={}&limit=40&field_list=id,name,deck,start_year,count_of_issues,publisher,image,api_detail_url",
            url_encode(&apiKey), url_encode(term.trim())
        );
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions {
            method: Method::GET,
            headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")],
            body: None,
            http_error_prefix: "HTTP",
        };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => {
                if let Some(msg) = cv_soft_error(&v) { return err(msg); }
                ok(v.get("results").cloned().unwrap_or(json!([])))
            }
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

#[command]
pub async fn comicvine_volume(apiKey: String, id: Value, state: State<'_, AppState>) -> Result<Value, ()> {
    let id_str = match &id {
        Value::Number(n) => n.to_string(),
        Value::String(s) => s.clone(),
        _ => return Ok(err("Missing API key or volume id")),
    };
    if apiKey.is_empty() || id_str.is_empty() {
        return Ok(err("Missing API key or volume id"));
    }
    // Volume ids are prefixed 4050- in ComicVine's canonical URL scheme.
    let url = format!(
        "{CV_BASE}/volume/4050-{id_str}/?api_key={}&format=json&field_list=id,name,deck,description,start_year,count_of_issues,publisher,image,person_credits,character_credits",
        url_encode(&apiKey)
    );
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::GET,
        headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")],
        body: None,
        http_error_prefix: "HTTP",
    };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => {
            if let Some(msg) = cv_soft_error(&v) { return Ok(err(msg)); }
            Ok(ok(v.get("results").cloned().unwrap_or(Value::Null)))
        }
        Err(e) => Ok(err(e)),
    }
}

// ===================================================================
// MusicBrainz — 1 req/s throttled. release-group-details is
// multi-stage (find releases → pick official → fetch tracklist →
// optionally enrich with release-group tags).
// ===================================================================
const MB_BASE: &str = "https://musicbrainz.org/ws/2";
fn mb_headers() -> Vec<(&'static str, &'static str)> {
    vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")]
}

#[command]
pub async fn mb_search(term: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let key = term.clone();
    let result = cached_search(&state, "mb", &key, || async {
        mb_throttle().await;
        let url = format!(
            "{MB_BASE}/release-group?query={}&limit=40&fmt=json",
            url_encode(term.trim())
        );
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions {
            method: Method::GET,
            headers: mb_headers(),
            body: None,
            http_error_prefix: "HTTP",
        };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => ok(v.get("release-groups").cloned().unwrap_or(json!([]))),
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

// Lists every release in a release-group — different countries, formats
// (CD/vinyl/digital) and named editions (Deluxe, Limited, Reissue, 20th
// Anniversary…) all live as distinct releases under one release-group,
// which is what MB search itself returns. Without this, applying a hit
// silently grabbed "the first Official release" and the user had no way
// to pick e.g. the Deluxe tracklist over the original.
// Artist search and lookup for filling an artist profile: line-up with
// each member's periods and instruments, origin, years active, genres.
#[command]
pub async fn mb_artist_search(term: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    mb_throttle().await;
    let url = format!("{MB_BASE}/artist?query={}&limit=10&fmt=json", url_encode(term.trim()));
    let opts = ProxyJsonOptions { method: Method::GET, headers: mb_headers(), body: None, http_error_prefix: "HTTP" };
    match proxy_json(&get_http_client(&state), &url, opts).await {
        Ok(v) => Ok(ok(v.get("artists").cloned().unwrap_or(json!([])))),
        Err(e) => Ok(err(e)),
    }
}

#[command]
pub async fn mb_artist(mbid: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if mbid.trim().is_empty() { return Ok(err("Missing artist id")); }
    mb_throttle().await;
    let url = format!("{MB_BASE}/artist/{}?inc=artist-rels+genres+url-rels+label-rels&fmt=json", url_encode(mbid.trim()));
    let opts = ProxyJsonOptions { method: Method::GET, headers: mb_headers(), body: None, http_error_prefix: "HTTP" };
    match proxy_json(&get_http_client(&state), &url, opts).await {
        Ok(v) => Ok(ok(v)),
        Err(e) => Ok(err(e)),
    }
}

// An English Wikipedia article's wikitext (redirects followed). The artist
// profile reads its infobox and its "Band members" section.
#[command]
pub async fn wikipedia_wikitext(title: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if title.trim().is_empty() { return Ok(err("Missing article title")); }
    let url = format!(
        "https://en.wikipedia.org/w/api.php?{}",
        qs(&[("action", "parse"), ("page", title.trim()), ("prop", "wikitext"), ("redirects", "1"), ("format", "json"), ("formatversion", "2")])
    );
    let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")], body: None, http_error_prefix: "HTTP" };
    match proxy_json(&get_http_client(&state), &url, opts).await {
        Ok(v) => match v.get("parse") {
            Some(p) => Ok(ok(json!({ "title": p.get("title"), "wikitext": p.get("wikitext") }))),
            None => Ok(err(v.pointer("/error/info").and_then(|i| i.as_str()).unwrap_or("Article not found").to_string())),
        },
        Err(e) => Ok(err(e)),
    }
}

// The Spanish Wikipedia article for a manga or comic, found by search
// (its title there often differs), as wikitext. Its infobox lists the
// publishers of each country's edition.
#[command]
pub async fn wikipedia_es_wikitext(title: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let term = title.trim();
    if term.is_empty() { return Ok(err("Missing article title")); }
    let client = get_http_client(&state);
    let get = |url: String| {
        let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")], body: None, http_error_prefix: "HTTP" };
        let client = client.clone();
        async move { proxy_json(&client, &url, opts).await }
    };
    let search = format!(
        "https://es.wikipedia.org/w/api.php?{}",
        qs(&[("action", "query"), ("list", "search"), ("srsearch", &format!("{term} manga")), ("srlimit", "5"), ("format", "json"), ("formatversion", "2")])
    );
    let hits = match get(search).await { Ok(v) => v, Err(e) => return Ok(err(e)) };
    let titles: Vec<String> = hits.pointer("/query/search").and_then(|s| s.as_array()).map(|list| {
        list.iter().filter_map(|h| h.get("title").and_then(|t| t.as_str()).map(String::from)).collect()
    }).unwrap_or_default();
    for page in titles.iter().take(3) {
        let url = format!(
            "https://es.wikipedia.org/w/api.php?{}",
            qs(&[("action", "parse"), ("page", page), ("prop", "wikitext"), ("redirects", "1"), ("format", "json"), ("formatversion", "2")])
        );
        if let Ok(v) = get(url).await {
            if let Some(text) = v.pointer("/parse/wikitext").and_then(|t| t.as_str()) {
                if text.contains("editorial") {
                    return Ok(ok(json!({ "title": page, "wikitext": text })));
                }
            }
        }
    }
    Ok(err("Article not found"))
}

/// Where a wiki's API may be: a bare name is a Fandom wiki, a wiki.gg host
/// has it at the root, any other host at /api.php or /w/api.php.
fn wiki_api_candidates(wiki: &str) -> Option<Vec<String>> {
    let label_ok = |l: &str| !l.is_empty() && l.chars().all(|c| c.is_ascii_alphanumeric() || c == '-');
    if label_ok(wiki) {
        return Some(vec![format!("https://{wiki}.fandom.com/api.php")]);
    }
    let labels: Vec<&str> = wiki.split('.').collect();
    if labels.len() < 2 || !labels.iter().all(|l| label_ok(l)) {
        return None;
    }
    if wiki.ends_with(".fandom.com") || wiki.ends_with(".wiki.gg") {
        return Some(vec![format!("https://{wiki}/api.php")]);
    }
    Some(vec![format!("https://{wiki}/api.php"), format!("https://{wiki}/w/api.php")])
}

#[cfg(test)]
mod wiki_api_tests {
    use super::wiki_api_candidates;

    #[test]
    fn finds_the_api_for_each_kind_of_wiki() {
        assert_eq!(wiki_api_candidates("genshin-impact").unwrap(), vec!["https://genshin-impact.fandom.com/api.php"]);
        assert_eq!(wiki_api_candidates("arknights.wiki.gg").unwrap(), vec!["https://arknights.wiki.gg/api.php"]);
        assert_eq!(wiki_api_candidates("bluearchive.wiki").unwrap().len(), 2);
        assert!(wiki_api_candidates("evil.com/../x").is_none());
        assert!(wiki_api_candidates("").is_none());
    }
}

// Main image of each page on a game wiki, for gacha portraits. `wiki` is
// a Fandom subdomain ("genshin-impact"), a wiki.gg host
// ("arknights.wiki.gg") or any other MediaWiki host. Pages with no main
// image fall back to the file "<title> icon.png", the name several wikis
// give character icons.
// Answers { images: { <title as asked>: <url> } }, leaving out misses.
#[command]
pub async fn fandom_page_images(wiki: String, titles: Vec<String>, state: State<'_, AppState>) -> Result<Value, ()> {
    let wiki = wiki.trim().to_lowercase();
    let Some(candidates) = wiki_api_candidates(&wiki) else {
        return Ok(err("That isn't a wiki address"));
    };
    let titles: Vec<String> = titles.into_iter().map(|t| t.trim().to_string()).filter(|t| !t.is_empty()).collect();
    let client = get_http_client(&state);
    // Other MediaWiki sites keep the API at /api.php or /w/api.php: the first that answers.
    let mut api = candidates[0].clone();
    if candidates.len() > 1 {
        let mut reached = false;
        for c in &candidates {
            let probe = format!("{c}?action=query&meta=siteinfo&format=json");
            let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")], body: None, http_error_prefix: "HTTP" };
            if proxy_json(&client, &probe, opts).await.is_ok_and(|v| v.pointer("/query/general").is_some()) {
                api = c.clone();
                reached = true;
                break;
            }
        }
        if !reached {
            return Ok(err("Not a wiki the app can read (Fandom, wiki.gg or another MediaWiki site)"));
        }
    }
    let mut images = serde_json::Map::new();
    for chunk in titles.chunks(50) {
        let url = format!(
            "{api}?{}",
            qs(&[("action", "query"), ("titles", &chunk.join("|")), ("prop", "pageimages"), ("pithumbsize", "512"), ("redirects", "1"), ("format", "json")])
        );
        let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")], body: None, http_error_prefix: "HTTP" };
        let v = match proxy_json(&client, &url, opts).await {
            Ok(v) => v,
            Err(e) => return Ok(err(e)),
        };
        // Asked title → final page title, through normalization and redirects.
        let mut resolve: std::collections::HashMap<String, String> = chunk.iter().map(|t| (t.clone(), t.clone())).collect();
        for key in ["normalized", "redirects"] {
            if let Some(list) = v.pointer(&format!("/query/{key}")).and_then(|x| x.as_array()) {
                for m in list {
                    let (Some(from), Some(to)) = (m.get("from").and_then(|x| x.as_str()), m.get("to").and_then(|x| x.as_str())) else { continue };
                    for target in resolve.values_mut() {
                        if target == from {
                            *target = to.to_string();
                        }
                    }
                }
            }
        }
        let mut by_title = std::collections::HashMap::new();
        if let Some(pages) = v.pointer("/query/pages").and_then(|x| x.as_object()) {
            for p in pages.values() {
                if let (Some(title), Some(src)) = (p.get("title").and_then(|x| x.as_str()), p.pointer("/thumbnail/source").and_then(|x| x.as_str())) {
                    by_title.insert(title.to_string(), src.to_string());
                }
            }
        }
        for (asked, page) in resolve {
            if let Some(src) = by_title.get(&page) {
                images.insert(asked, Value::String(src.clone()));
            }
        }
    }
    // Icons by file name for what the pages didn't give.
    let missing: Vec<&String> = titles.iter().filter(|t| !images.contains_key(t.as_str())).collect();
    for chunk in missing.chunks(50) {
        let files: Vec<String> = chunk.iter().map(|t| format!("File:{t} icon.png")).collect();
        let url = format!(
            "{api}?{}",
            qs(&[("action", "query"), ("titles", &files.join("|")), ("prop", "imageinfo"), ("iiprop", "url"), ("iiurlwidth", "512"), ("format", "json")])
        );
        let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")], body: None, http_error_prefix: "HTTP" };
        let Ok(v) = proxy_json(&client, &url, opts).await else { break };
        let mut by_file = std::collections::HashMap::new();
        if let Some(pages) = v.pointer("/query/pages").and_then(|x| x.as_object()) {
            for p in pages.values() {
                let title = p.get("title").and_then(|x| x.as_str()).unwrap_or("");
                let info = p.pointer("/imageinfo/0");
                let src = info.and_then(|i| i.get("thumburl").or_else(|| i.get("url"))).and_then(|x| x.as_str());
                if let Some(src) = src {
                    by_file.insert(title.to_lowercase(), src.to_string());
                }
            }
        }
        for t in chunk {
            // Titles come back normalized ("_" as spaces, first letter up).
            let key = format!("file:{} icon.png", t.replace('_', " ")).to_lowercase();
            if let Some(src) = by_file.get(&key) {
                images.insert((*t).clone(), Value::String(src.clone()));
            }
        }
    }
    Ok(ok(json!({ "images": images })))
}

// Wikidata entities by id (`Q15920`), in batches of 50 (the API limit).
// `props` is e.g. "labels|claims"; `languages` e.g. "es|en".
#[command]
pub async fn wikidata_entities(ids: Vec<String>, props: String, languages: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let ids: Vec<String> = ids.into_iter()
        .filter(|i| i.len() > 1 && i.starts_with('Q') && i[1..].chars().all(|c| c.is_ascii_digit()))
        .collect();
    let client = get_http_client(&state);
    let mut all = serde_json::Map::new();
    for chunk in ids.chunks(50) {
        let url = format!(
            "https://www.wikidata.org/w/api.php?{}",
            qs(&[("action", "wbgetentities"), ("ids", &chunk.join("|")), ("props", &props), ("languages", &languages), ("languagefallback", "1"), ("format", "json")])
        );
        let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")], body: None, http_error_prefix: "HTTP" };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => {
                if let Some(Value::Object(m)) = v.get("entities") { all.extend(m.clone()); }
            }
            Err(e) => return Ok(err(e)),
        }
    }
    Ok(ok(Value::Object(all)))
}

#[command]
pub async fn mb_release_group_releases(
    releaseGroupId: String,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    if releaseGroupId.is_empty() { return Ok(err("Missing release-group id")); }
    mb_throttle().await;
    let client = get_http_client(&state);
    let url = format!(
        "{MB_BASE}/release?release-group={}&fmt=json&limit=100&inc=media+labels",
        url_encode(&releaseGroupId)
    );
    let opts = ProxyJsonOptions {
        method: Method::GET, headers: mb_headers(), body: None, http_error_prefix: "HTTP",
    };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => Ok(ok(v.get("releases").cloned().unwrap_or(json!([])))),
        Err(e) => Ok(err(e)),
    }
}

#[command]
pub async fn mb_release_group_details(
    releaseGroupId: String,
    releaseId: Option<String>,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    if releaseGroupId.is_empty() { return Ok(err("Missing release-group id")); }
    let client = get_http_client(&state);

    // When the caller already picked a specific edition (via
    // mb_release_group_releases) we skip straight to step 2 — no need to
    // re-list and auto-pick. Only auto-pick (first Official release, or
    // the very first one) when no releaseId was given, e.g. a group that
    // turned out to have just one release and never showed the picker.
    let chosen_id = match releaseId.filter(|s| !s.is_empty()) {
        Some(id) => id,
        None => {
            mb_throttle().await;
            let rg_url = format!(
                "{MB_BASE}/release?release-group={}&fmt=json&limit=25",
                url_encode(&releaseGroupId)
            );
            let rg_opts = ProxyJsonOptions {
                method: Method::GET, headers: mb_headers(), body: None, http_error_prefix: "HTTP",
            };
            let rg = match proxy_json(&client, &rg_url, rg_opts).await {
                Ok(v) => v,
                Err(e) => return Ok(err(e)),
            };
            let releases = rg.get("releases").and_then(|r| r.as_array()).cloned().unwrap_or_default();
            let chosen = releases.iter()
                .find(|r| r.get("status").and_then(|s| s.as_str()) == Some("Official"))
                .or_else(|| releases.first());
            match chosen.and_then(|c| c.get("id")).and_then(|s| s.as_str()) {
                Some(id) => id.to_string(),
                None => return Ok(err("No releases found in group")),
            }
        }
    };

    // Step 2 — full release payload with all the joins we can pull.
    mb_throttle().await;
    let rel_url = format!(
        "{MB_BASE}/release/{chosen_id}?fmt=json&inc=recordings+artist-credits+labels+release-groups+media+tags+genres+artist-rels+release-group-rels+recording-level-rels+release-group-level-rels"
    );
    let rel_opts = ProxyJsonOptions {
        method: Method::GET, headers: mb_headers(), body: None, http_error_prefix: "HTTP",
    };
    let mut rel_data = match proxy_json(&client, &rel_url, rel_opts).await {
        Ok(v) => v,
        Err(e) => return Ok(err(e)),
    };

    // Step 3 — enrichment: release-group tags/genres, best-effort.
    let rg_mbid = rel_data.get("release-group")
        .and_then(|rg| rg.get("id")).and_then(|s| s.as_str()).map(String::from);
    if let Some(mbid) = rg_mbid {
        mb_throttle().await;
        let rg2_url = format!("{MB_BASE}/release-group/{mbid}?fmt=json&inc=tags+genres+aliases");
        let rg2_opts = ProxyJsonOptions {
            method: Method::GET, headers: mb_headers(), body: None, http_error_prefix: "HTTP",
        };
        if let Ok(rg2) = proxy_json(&client, &rg2_url, rg2_opts).await {
            if let Some(obj) = rel_data.as_object_mut() {
                obj.insert("_releaseGroup".to_string(), rg2);
            }
        }
    }

    Ok(json!({
        "ok": true,
        "data": rel_data,
        "chosenReleaseId": chosen_id,
        "releaseGroupId": releaseGroupId,
    }))
}

// ===================================================================
// VGMdb (via vgmdb.info community JSON proxy).
// ===================================================================
const VGMDB_BASE: &str = "https://vgmdb.info";

#[command]
pub async fn vgmdb_search(term: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let key = term.clone();
    let result = cached_search(&state, "vgmdb", &key, || async {
        let url = format!("{VGMDB_BASE}/search/albums/{}?format=json", url_encode(term.trim()));
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions::default();
        match proxy_json(&client, &url, opts).await {
            Ok(v) => {
                let albums = v.get("results")
                    .and_then(|r| r.get("albums"))
                    .cloned()
                    .unwrap_or(json!([]));
                ok(albums)
            }
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

#[command]
pub async fn vgmdb_album(link: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if link.is_empty() { return Ok(err("Missing album link")); }
    let key = link.clone();
    // Cached: the search picker now fetches this per top hit just to
    // read its cover, and applying a hit fetches it again right after —
    // caching means picking a hit the picker already thumbnailed is
    // instant instead of a second round-trip.
    let result = cached_search(&state, "vgmdb-album", &key, || async {
        let clean = link.trim_start_matches('/');
        let url = format!("{VGMDB_BASE}/{clean}?format=json");
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions::default();
        match proxy_json(&client, &url, opts).await {
            Ok(v) => ok(v),
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

// ===================================================================
// IGDB — Twitch OAuth two-step (token cached in-memory, ~60 day
// expiry). Search uses POST + Apicalypse body.
// ===================================================================
struct IgdbToken { access_token: String, expires_at: Instant }
static IGDB_TOKEN: Lazy<AsyncMutex<Option<IgdbToken>>> = Lazy::new(|| AsyncMutex::new(None));

async fn ensure_igdb_token(
    client_id: &str, client_secret: &str, http: &reqwest::Client,
) -> Result<String, String> {
    if client_id.is_empty() || client_secret.is_empty() {
        return Err("Missing IGDB Client ID or Secret".to_string());
    }
    // Fast path: reuse cached token if it has ≥60s left.
    {
        let guard = IGDB_TOKEN.lock().await;
        if let Some(t) = guard.as_ref() {
            if t.expires_at > Instant::now() + Duration::from_secs(60) {
                return Ok(t.access_token.clone());
            }
        }
    }
    let url = format!(
        "https://id.twitch.tv/oauth2/token?client_id={}&client_secret={}&grant_type=client_credentials",
        url_encode(client_id), url_encode(client_secret)
    );
    let resp = http.post(&url).send().await.map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        let status = resp.status().as_u16();
        let text = resp.text().await.unwrap_or_default();
        let snippet = text.chars().take(120).collect::<String>();
        return Err(format!("Twitch OAuth HTTP {status}: {snippet}"));
    }
    let j: Value = resp.json().await.map_err(|e| e.to_string())?;
    let token = j.get("access_token").and_then(|s| s.as_str())
        .ok_or("Twitch response missing access_token")?.to_string();
    let expires_in = j.get("expires_in").and_then(|n| n.as_u64()).unwrap_or(3600);
    let mut guard = IGDB_TOKEN.lock().await;
    *guard = Some(IgdbToken {
        access_token: token.clone(),
        expires_at: Instant::now() + Duration::from_secs(expires_in),
    });
    Ok(token)
}

// Apicalypse field list — same set as the TS. Everything the fetcher
// needs in one call, no follow-up "details" round-trip.
const IGDB_FIELDS: &str = "name,summary,storyline,first_release_date,cover.image_id,artworks.image_id,screenshots.image_id,involved_companies.company.name,involved_companies.developer,involved_companies.publisher,platforms.name,genres.name,franchises.name,collection.name,alternative_names.name,alternative_names.comment,age_ratings.*,game_modes.name,themes.name,player_perspectives.name,keywords.name,category,parent_game.name,parent_game.id,total_rating,total_rating_count";

#[command]
pub async fn igdb_search(
    clientId: String, clientSecret: String, term: String,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let key = term.clone();
    let result = cached_search(&state, "igdb", &key, || async {
        let client = get_http_client(&state);
        let token = match ensure_igdb_token(&clientId, &clientSecret, &client).await {
            Ok(t) => t,
            Err(e) => return err(e),
        };
        let safe_term = term.trim().replace('"', "\\\"");
        let body = format!("search \"{safe_term}\"; fields {IGDB_FIELDS}; limit 40;");
        let auth = format!("Bearer {token}");
        let opts = ProxyJsonOptions {
            method: Method::POST,
            headers: vec![
                ("Client-ID", clientId.as_str()),
                ("Authorization", auth.as_str()),
                ("Accept", "application/json"),
            ],
            body: Some(body),
            http_error_prefix: "IGDB HTTP",
        };
        match proxy_json(&client, "https://api.igdb.com/v4/games", opts).await {
            Ok(v) => ok(v),
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

// ===================================================================
// TMDb — free v3 API key. movie / tv.
// ===================================================================
const TMDB_BASE: &str = "https://api.themoviedb.org/3";

#[command]
pub async fn tmdb_search(
    apiKey: String, term: String, kind: String,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    if apiKey.is_empty() || term.trim().is_empty() {
        return Ok(err("Missing API key or search term"));
    }
    let source = format!("tmdb:{kind}");
    let key = term.clone();
    let result = cached_search(&state, &source, &key, || async {
        let url = format!(
            "{TMDB_BASE}/search/{kind}?api_key={}&query={}&include_adult=false",
            url_encode(&apiKey), url_encode(term.trim())
        );
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions::default();
        match proxy_json(&client, &url, opts).await {
            Ok(v) => ok(v.get("results").cloned().unwrap_or(json!([]))),
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

#[command]
pub async fn tmdb_details(
    apiKey: String, kind: String, id: Value,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    let id_str = match &id {
        Value::Number(n) => n.to_string(),
        Value::String(s) => s.clone(),
        _ => return Ok(err("Missing API key or id")),
    };
    if apiKey.is_empty() || id_str.is_empty() {
        return Ok(err("Missing API key or id"));
    }
    let extras = if kind == "movie" {
        "credits,images,external_ids,release_dates,keywords"
    } else {
        "credits,images,external_ids,content_ratings,keywords"
    };
    let url = format!(
        "{TMDB_BASE}/{kind}/{id_str}?api_key={}&append_to_response={extras}",
        url_encode(&apiKey)
    );
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions::default();
    match proxy_json(&client, &url, opts).await {
        Ok(v) => Ok(ok(v)),
        Err(e) => Ok(err(e)),
    }
}

// ===================================================================
// AniList — GraphQL, no API key.
// ===================================================================
const ANILIST_MEDIA_FIELDS: &str = r#"
      id
      title { romaji english native }
      format status episodes chapters volumes duration
      season seasonYear
      startDate { year month day }
      endDate { year month day }
      description(asHtml: false)
      genres
      studios(isMain: true) { nodes { name } }
      staff(perPage: 10) { edges { role node { name { full } } } }
      source countryOfOrigin
      coverImage { extraLarge large }
      bannerImage synonyms averageScore siteUrl
      tags { name rank isMediaSpoiler isGeneralSpoiler }
      nextAiringEpisode { episode airingAt }
"#;

fn anilist_query() -> String {
    format!(
        "query ($search: String, $type: MediaType, $format: MediaFormat) {{ Page(page: 1, perPage: 40) {{ media(search: $search, type: $type, format: $format) {{ {ANILIST_MEDIA_FIELDS} }} }} }}"
    )
}

async fn anilist_post(state: &State<'_, AppState>, query: &str, variables: Value) -> Value {
    let body = json!({ "query": query, "variables": variables }).to_string();
    let client = get_http_client(state);
    let opts = ProxyJsonOptions {
        method: Method::POST,
        headers: vec![("Content-Type", "application/json"), ("Accept", "application/json"), ("User-Agent", OMNIO_UA)],
        body: Some(body),
        http_error_prefix: "HTTP",
    };
    match proxy_json(&client, "https://graphql.anilist.co", opts).await {
        Ok(v) => {
            if let Some(msg) = v.pointer("/errors/0/message").and_then(|m| m.as_str()) {
                return err(msg);
            }
            ok(v.pointer("/data/Page/media").cloned().unwrap_or(json!([])))
        }
        Err(e) => err(e),
    }
}

// Next episode for a batch of AniList ids. Never cached: the point is a
// fresh countdown.
#[command]
pub async fn anilist_airing(ids: Vec<i64>, state: State<'_, AppState>) -> Result<Value, ()> {
    if ids.is_empty() { return Ok(ok(json!([]))); }
    let query = "query ($ids: [Int]) { Page(page: 1, perPage: 50) { media(id_in: $ids, type: ANIME) { id status episodes endDate { year month day } nextAiringEpisode { episode airingAt } } } }";
    let mut all = Vec::new();
    for chunk in ids.chunks(50) {
        let r = anilist_post(&state, query, json!({ "ids": chunk })).await;
        match r.get("data").and_then(|d| d.as_array()) {
            Some(list) => all.extend(list.iter().cloned()),
            None => return Ok(r),
        }
    }
    Ok(ok(Value::Array(all)))
}

// One page of a season's anime, most popular first.
#[command]
pub async fn anilist_season(season: String, year: i64, page: i64, state: State<'_, AppState>) -> Result<Value, ()> {
    let key = format!("{season}-{year}-{page}");
    let result = cached_search(&state, "anilist-season", &key, || async {
        let query = format!(
            "query ($season: MediaSeason, $year: Int, $page: Int) {{ Page(page: $page, perPage: 50) {{ media(season: $season, seasonYear: $year, type: ANIME, isAdult: false, sort: POPULARITY_DESC) {{ {ANILIST_MEDIA_FIELDS} }} }} }}"
        );
        anilist_post(&state, &query, json!({ "season": season.to_uppercase(), "year": year, "page": page })).await
    })
    .await;
    Ok(result)
}

#[command]
pub async fn anilist_search(term: String, kind: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let source = format!("anilist:{kind}");
    let key = term.clone();
    let result = cached_search(&state, &source, &key, || async {
        // "NOVEL" searches light novels: AniList files them as MANGA with that format.
        let (media_type, format) = if kind == "NOVEL" { ("MANGA", json!("NOVEL")) } else { (kind.as_str(), Value::Null) };
        anilist_post(&state, &anilist_query(), json!({ "search": term.trim(), "type": media_type, "format": format })).await
    })
    .await;
    Ok(result)
}

// Relations followed to build a franchise's watch order: the main line
// (prequels / sequels) plus side stories and their parents. Spin-offs,
// alternatives and adaptations are left out: they balloon long-running
// franchises into hundreds of entries.
const FRANCHISE_RELATIONS: [&str; 4] = ["PREQUEL", "SEQUEL", "SIDE_STORY", "PARENT"];
const FRANCHISE_MAX: usize = 40;

/// Next ids to visit from a batch of media: related anime through the
/// franchise relations, not yet seen.
fn franchise_neighbours(media: &[Value], seen: &std::collections::HashSet<i64>) -> Vec<i64> {
    let mut out = Vec::new();
    for m in media {
        for e in m.pointer("/relations/edges").and_then(|e| e.as_array()).map(|a| a.as_slice()).unwrap_or_default() {
            let rel = e["relationType"].as_str().unwrap_or_default();
            if !FRANCHISE_RELATIONS.contains(&rel) || e.pointer("/node/type").and_then(|t| t.as_str()) != Some("ANIME") {
                continue;
            }
            if let Some(id) = e.pointer("/node/id").and_then(|i| i.as_i64()) {
                if !seen.contains(&id) && !out.contains(&id) { out.push(id); }
            }
        }
    }
    out
}

// Every anime in a franchise, found from one entry (by AniList id, or by
// title when the item has none) by walking prequels, sequels and side
// stories. `{ ok, data: { rootId, media: [...] } | null }`.
#[command]
pub async fn anilist_franchise(id: Option<i64>, title: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let key = format!("{}|{}", id.unwrap_or(0), title.trim().to_lowercase());
    let result = cached_search(&state, "anilist:franchise", &key, || async {
        let root = match id.filter(|i| *i > 0) {
            Some(i) => i,
            None => {
                if title.trim().is_empty() { return err("Missing title"); }
                let q = "query ($search: String) { Page(page: 1, perPage: 1) { media(search: $search, type: ANIME) { id } } }";
                let r = anilist_post(&state, q, json!({ "search": title.trim() })).await;
                match r.pointer("/data/0/id").and_then(|i| i.as_i64()) {
                    Some(i) => i,
                    None if r["ok"].as_bool() == Some(true) => return ok(Value::Null),
                    None => return r,
                }
            }
        };
        let query = "query ($ids: [Int]) { Page(page: 1, perPage: 50) { media(id_in: $ids, type: ANIME) { id title { romaji english native } synonyms format status episodes season seasonYear startDate { year month day } coverImage { large medium } siteUrl relations { edges { relationType node { id type } } } } } }";
        let mut seen = std::collections::HashSet::from([root]);
        let mut all: Vec<Value> = Vec::new();
        let mut frontier = vec![root];
        while !frontier.is_empty() && all.len() < FRANCHISE_MAX {
            let r = anilist_post(&state, query, json!({ "ids": frontier })).await;
            let Some(batch) = r.get("data").and_then(|d| d.as_array()).cloned() else { return r };
            frontier = franchise_neighbours(&batch, &seen);
            frontier.truncate(FRANCHISE_MAX.saturating_sub(all.len() + batch.len()));
            seen.extend(frontier.iter().copied());
            all.extend(batch);
        }
        for m in all.iter_mut() {
            if let Some(o) = m.as_object_mut() { o.remove("relations"); }
        }
        ok(json!({ "rootId": root, "media": all }))
    })
    .await;
    Ok(result)
}

#[cfg(test)]
mod franchise_tests {
    use super::*;

    #[test]
    fn follows_main_line_and_side_stories_only() {
        let media = vec![json!({ "id": 1, "relations": { "edges": [
            { "relationType": "SEQUEL", "node": { "id": 2, "type": "ANIME" } },
            { "relationType": "SIDE_STORY", "node": { "id": 3, "type": "ANIME" } },
            { "relationType": "SPIN_OFF", "node": { "id": 4, "type": "ANIME" } },
            { "relationType": "ADAPTATION", "node": { "id": 5, "type": "MANGA" } },
            { "relationType": "PREQUEL", "node": { "id": 9, "type": "ANIME" } },
            { "relationType": "SEQUEL", "node": { "id": 2, "type": "ANIME" } }
        ] } })];
        let seen = std::collections::HashSet::from([1, 9]);
        assert_eq!(franchise_neighbours(&media, &seen), [2, 3]);
    }
}

// ===================================================================
// Steam community XML — raw text return.
// ===================================================================
#[command]
pub async fn steam_library(profileInput: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let raw = profileInput.trim();
    if raw.is_empty() { return Ok(err("Missing profile input")); }
    // Vanity name (bare identifier) → /id/<name>. Otherwise parse the
    // full URL and extract /id/<x> or /profiles/<x>.
    let is_vanity = raw.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    let url = if is_vanity {
        format!("https://steamcommunity.com/id/{raw}/games?tab=all&xml=1")
    } else {
        // steamcommunity.com/(id|profiles)/<slug>
        let re = regex::Regex::new(r"(?i)steamcommunity\.com/(id|profiles)/([^/?#]+)").unwrap();
        match re.captures(raw) {
            Some(caps) => format!(
                "https://steamcommunity.com/{}/{}/games?tab=all&xml=1",
                &caps[1], &caps[2]
            ),
            None => return Ok(err(
                "Could not parse Steam URL. Use https://steamcommunity.com/id/<vanity> or /profiles/<steamid64>."
            )),
        }
    };
    let client = get_http_client(&state);
    match client.get(&url).send().await {
        Ok(resp) => {
            if !resp.status().is_success() {
                return Ok(err(describe_http_failure("HTTP", resp).await));
            }
            match resp.text().await {
                Ok(xml) => Ok(json!({ "ok": true, "xml": xml })),
                Err(e) => Ok(err(e.to_string())),
            }
        }
        Err(e) => Ok(err(e.to_string())),
    }
}

// ===================================================================
// OpenLibrary — search + work details.
// ===================================================================
const OL_BASE: &str = "https://openlibrary.org";

fn ol_headers() -> Vec<(&'static str, &'static str)> {
    vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")]
}

#[command]
pub async fn openlibrary_search(term: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let key = term.clone();
    let result = cached_search(&state, "openlibrary", &key, || async {
        let fields = "key,title,author_name,first_publish_year,publisher,isbn,number_of_pages_median,cover_i,subject,language";
        let url = format!(
            "{OL_BASE}/search.json?q={}&limit=40&fields={fields}",
            url_encode(term.trim())
        );
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions {
            method: Method::GET, headers: ol_headers(), body: None, http_error_prefix: "HTTP",
        };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => ok(v.get("docs").cloned().unwrap_or(json!([]))),
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

#[command]
pub async fn openlibrary_work(workKey: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if workKey.is_empty() { return Ok(err("Missing work key")); }
    let url = format!("{OL_BASE}{workKey}.json");
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::GET, headers: ol_headers(), body: None, http_error_prefix: "HTTP",
    };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => Ok(ok(v)),
        Err(e) => Ok(err(e)),
    }
}

// ===================================================================
// VNDB Kana API. POST + JSON body with filters.
// ===================================================================
const VNDB_BASE: &str = "https://api.vndb.org/kana";
const VNDB_VN_FIELDS: &str = "id, title, alttitle, aliases, description, released, olang, languages, platforms, length, length_minutes, length_votes, devstatus, rating, votecount, image.url, image.sexual, image.violence, tags.name, tags.category, tags.spoiler, tags.rating, screenshots.url, screenshots.sexual, screenshots.violence, screenshots.thumbnail, developers.name, developers.original, editions.eid, editions.lang, editions.name, editions.official, staff.name, staff.original, staff.role, staff.note, va.note, va.character.id, va.character.name, va.character.original, va.character.description, va.character.image.url, va.staff.name, va.staff.original, relations.id, relations.title, relations.relation";
const VNDB_RELEASE_FIELDS: &str = "id, title, alttitle, released, official, patch, vns.id, vns.rtype, engine, languages.lang, languages.main, languages.mtl, platforms, images.url, images.type, images.languages, images.sexual, images.violence, producers.id, producers.name, producers.original, producers.developer, producers.publisher";
const VNDB_CHARACTER_FIELDS: &str = "id, name, original, description, gender, birthday, image.url, image.sexual, image.violence, vns.id, vns.role";

fn vndb_headers() -> Vec<(&'static str, &'static str)> {
    vec![
        ("User-Agent", OMNIO_UA),
        ("Content-Type", "application/json"),
        ("Accept", "application/json"),
    ]
}

// A user's public AniList list of one kind (ANIME or MANGA): every
// entry with its status, score out of 10, progress, dates and the media.
#[command]
pub async fn anilist_user_list(user: String, kind: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let name = user.trim();
    if name.is_empty() { return Ok(err("Missing AniList username")); }
    let kind = if kind.eq_ignore_ascii_case("manga") { "MANGA" } else { "ANIME" };
    let query = "query ($user: String, $type: MediaType) { MediaListCollection(userName: $user, type: $type) { lists { entries { status score(format: POINT_10_DECIMAL) progress progressVolumes repeat notes startedAt { year month day } completedAt { year month day } media { id idMal format countryOfOrigin episodes chapters volumes synonyms title { romaji english native } coverImage { extraLarge large } } } } } }";
    let body = json!({ "query": query, "variables": { "user": name, "type": kind } }).to_string();
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::POST,
        headers: vec![("Content-Type", "application/json"), ("Accept", "application/json"), ("User-Agent", OMNIO_UA)],
        body: Some(body),
        http_error_prefix: "AniList",
    };
    match proxy_json(&client, "https://graphql.anilist.co", opts).await {
        Ok(v) => {
            if let Some(msg) = v.pointer("/errors/0/message").and_then(|m| m.as_str()) {
                return Ok(err(msg));
            }
            let entries: Vec<Value> = v.pointer("/data/MediaListCollection/lists").and_then(|l| l.as_array())
                .map(|lists| lists.iter().filter_map(|l| l.get("entries").and_then(|e| e.as_array())).flatten().cloned().collect())
                .unwrap_or_default();
            Ok(ok(Value::Array(entries)))
        }
        Err(e) => Ok(err(e)),
    }
}

// A user's public MyAnimeList list of one kind ("anime" or "manga"), as
// the list page loads it: 300 entries a page.
#[command]
pub async fn mal_user_list(user: String, kind: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let name = user.trim();
    if name.is_empty() || !name.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-') {
        return Ok(err("That isn't a MyAnimeList username"));
    }
    let list = if kind.eq_ignore_ascii_case("manga") { "mangalist" } else { "animelist" };
    let client = get_http_client(&state);
    let mut entries: Vec<Value> = Vec::new();
    for page in 0..60 {
        let url = format!("https://myanimelist.net/{list}/{name}/load.json?status=7&offset={}", page * 300);
        let opts = ProxyJsonOptions {
            method: Method::GET,
            headers: vec![("Accept", "application/json"), ("User-Agent", ANIDB_TITLES_UA)],
            body: None,
            http_error_prefix: "MyAnimeList",
        };
        let v = match proxy_json(&client, &url, opts).await {
            Ok(v) => v,
            Err(e) if page == 0 && (e.contains("400") || e.contains("404")) => {
                return Ok(err(format!("No public MyAnimeList list for \"{name}\"")));
            }
            Err(e) => return Ok(err(e)),
        };
        let Some(chunk) = v.as_array() else { break };
        let n = chunk.len();
        entries.extend(chunk.iter().cloned());
        if n < 300 { break; }
    }
    Ok(ok(Value::Array(entries)))
}

// A user's public Shikimori list of one kind ("anime" or "manga"). One
// request brings the whole list.
#[command]
pub async fn shikimori_user_list(user: String, kind: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let name = user.trim();
    if name.is_empty() { return Ok(err("Missing Shikimori username")); }
    let rates = if kind.eq_ignore_ascii_case("manga") { "manga_rates" } else { "anime_rates" };
    let url = format!("{SHIKIMORI_BASE}/api/users/{}/{rates}?limit=5000", url_encode(name));
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::GET,
        headers: vec![("Accept", "application/json"), ("User-Agent", OMNIO_UA)],
        body: None,
        http_error_prefix: "Shikimori",
    };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => Ok(ok(if v.is_array() { v } else { json!([]) })),
        Err(e) if e.contains("404") => Ok(err(format!("No public Shikimori list for \"{name}\""))),
        Err(e) => Ok(err(e)),
    }
}

const KITSU_API: &str = "https://kitsu.io/api/edge";

/// Each library entry with its anime or manga (from `included`) under `media`.
fn kitsu_join(page: &Value, kind: &str) -> Vec<Value> {
    let included = page.get("included").and_then(|i| i.as_array()).cloned().unwrap_or_default();
    page.get("data").and_then(|d| d.as_array()).map(|entries| entries.iter().filter_map(|e| {
        let id = e.pointer(&format!("/relationships/{kind}/data/id"))?.as_str()?;
        let media = included.iter().find(|m| m.get("type").and_then(|t| t.as_str()) == Some(kind) && m.get("id").and_then(|i| i.as_str()) == Some(id))?;
        let mut out = e.get("attributes").cloned().unwrap_or(json!({}));
        out["media"] = media.get("attributes").cloned().unwrap_or(json!({}));
        Some(out)
    }).collect()).unwrap_or_default()
}

// A user's public Kitsu library of one kind, found by profile name or the
// name in their profile's address. 500 entries a page.
#[command]
pub async fn kitsu_user_list(user: String, kind: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let name = user.trim();
    if name.is_empty() { return Ok(err("Missing Kitsu username")); }
    let kind = if kind.eq_ignore_ascii_case("manga") { "manga" } else { "anime" };
    let client = get_http_client(&state);
    let get = |url: String| {
        let client = client.clone();
        async move {
            let opts = ProxyJsonOptions {
                method: Method::GET,
                headers: vec![("Accept", "application/vnd.api+json"), ("User-Agent", OMNIO_UA)],
                body: None,
                http_error_prefix: "Kitsu",
            };
            proxy_json(&client, &url, opts).await
        }
    };
    let mut user_id: Option<String> = None;
    for filter in ["slug", "name"] {
        let url = format!("{KITSU_API}/users?filter%5B{filter}%5D={}&fields%5Busers%5D=name", url_encode(name));
        match get(url).await {
            Ok(v) => {
                if let Some(id) = v.pointer("/data/0/id").and_then(|i| i.as_str()) { user_id = Some(id.to_string()); break; }
            }
            Err(e) => return Ok(err(e)),
        }
    }
    let Some(uid) = user_id else { return Ok(err(format!("No Kitsu user named \"{name}\""))) };
    let fields = if kind == "anime" {
        "fields%5Banime%5D=canonicalTitle,titles,abbreviatedTitles,episodeCount,posterImage,subtype"
    } else {
        "fields%5Bmanga%5D=canonicalTitle,titles,abbreviatedTitles,chapterCount,volumeCount,posterImage,subtype"
    };
    let mut entries: Vec<Value> = Vec::new();
    for page in 0..40 {
        let url = format!(
            "{KITSU_API}/library-entries?filter%5BuserId%5D={uid}&filter%5Bkind%5D={kind}&include={kind}&{fields}&fields%5BlibraryEntries%5D=status,progress,volumesOwned,ratingTwenty,notes,startedAt,finishedAt,reconsumeCount,{kind}&page%5Blimit%5D=500&page%5Boffset%5D={}",
            page * 500
        );
        let v = match get(url).await { Ok(v) => v, Err(e) => return Ok(err(e)) };
        let n = v.get("data").and_then(|d| d.as_array()).map(|d| d.len()).unwrap_or(0);
        entries.extend(kitsu_join(&v, kind));
        if n < 500 { break; }
    }
    Ok(ok(Value::Array(entries)))
}

#[cfg(test)]
mod kitsu_tests {
    use super::*;

    #[test]
    fn joins_entries_with_their_media() {
        let page = json!({
            "data": [
                { "attributes": { "status": "completed" }, "relationships": { "anime": { "data": { "type": "anime", "id": "1" } } } },
                { "attributes": { "status": "planned" }, "relationships": { "anime": { "data": null } } }
            ],
            "included": [{ "type": "anime", "id": "1", "attributes": { "canonicalTitle": "Cowboy Bebop" } }]
        });
        let out = kitsu_join(&page, "anime");
        assert_eq!(out.len(), 1);
        assert_eq!(out[0]["status"], "completed");
        assert_eq!(out[0]["media"]["canonicalTitle"], "Cowboy Bebop");
    }
}

// A user's public VNDB list. Accepts a username or a `u123` id.
#[command]
pub async fn vndb_user_list(user: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let q = user.trim();
    if q.is_empty() { return Ok(err("Missing VNDB username")); }
    let client = get_http_client(&state);
    let lookup = format!("{VNDB_BASE}/user?q={}", url_encode(q));
    let users = match proxy_json(&client, &lookup, ProxyJsonOptions::default()).await {
        Ok(v) => v,
        Err(e) => return Ok(err(e)),
    };
    let Some(found) = users.get(q).filter(|u| !u.is_null()) else {
        return Ok(err(format!("No VNDB user named \"{q}\"")));
    };
    let user_id = found.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
    let username = found.get("username").and_then(|v| v.as_str()).unwrap_or(q).to_string();

    let url = format!("{VNDB_BASE}/ulist");
    let mut entries: Vec<Value> = Vec::new();
    for page in 1..=30 {
        let body = json!({
            "user": user_id,
            "fields": "id, vote, started, finished, labels.id, labels.label, vn.title, vn.alttitle, vn.released, vn.length_minutes, vn.image.url, vn.developers.name",
            "sort": "id",
            "results": 100,
            "page": page,
        }).to_string();
        let opts = ProxyJsonOptions {
            method: Method::POST,
            headers: vec![("Content-Type", "application/json"), ("User-Agent", OMNIO_UA)],
            body: Some(body),
            http_error_prefix: "VNDB",
        };
        let v = match proxy_json(&client, &url, opts).await {
            Ok(v) => v,
            Err(e) => return Ok(err(e)),
        };
        if let Some(list) = v.get("results").and_then(|r| r.as_array()) {
            entries.extend(list.iter().cloned());
        }
        if !v.get("more").and_then(|m| m.as_bool()).unwrap_or(false) { break; }
    }
    Ok(ok(json!({ "user": username, "entries": entries })))
}

#[command]
pub async fn vndb_search(term: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let key = term.clone();
    let result = cached_search(&state, "vndb", &key, || async {
        let body = json!({
            "filters": ["search", "=", term.trim()],
            "fields": VNDB_VN_FIELDS,
            "results": 40,
            "sort": "searchrank",
        }).to_string();
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions {
            method: Method::POST, headers: vndb_headers(), body: Some(body), http_error_prefix: "HTTP",
        };
        let url = format!("{VNDB_BASE}/vn");
        match proxy_json(&client, &url, opts).await {
            Ok(v) => ok(v.get("results").cloned().unwrap_or(json!([]))),
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

#[command]
pub async fn vndb_detail(id: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if id.trim().is_empty() { return Ok(err("Missing VNDB id")); }
    let body = json!({
        "filters": ["id", "=", id.trim()],
        "fields": VNDB_VN_FIELDS,
        "results": 1,
    }).to_string();
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::POST, headers: vndb_headers(), body: Some(body), http_error_prefix: "HTTP",
    };
    let url = format!("{VNDB_BASE}/vn");
    match proxy_json(&client, &url, opts).await {
        Ok(v) => Ok(ok(v.get("results").cloned().unwrap_or(json!([])))),
        Err(e) => Ok(err(e)),
    }
}

#[command]
pub async fn vndb_characters(vnId: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if vnId.trim().is_empty() { return Ok(err("Missing VNDB id")); }
    let client = get_http_client(&state);
    let url = format!("{VNDB_BASE}/character");
    let mut all: Vec<Value> = Vec::new();
    // Cap at 6 pages (600 characters) — well above every real VN cast.
    for page in 1..=6 {
        let body = json!({
            "filters": ["vn", "=", ["id", "=", vnId.trim()]],
            "fields": VNDB_CHARACTER_FIELDS,
            "results": 100,
            "page": page,
        }).to_string();
        let opts = ProxyJsonOptions {
            method: Method::POST, headers: vndb_headers(), body: Some(body), http_error_prefix: "HTTP",
        };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => {
                if let Some(arr) = v.get("results").and_then(|r| r.as_array()) {
                    all.extend(arr.iter().cloned());
                }
                if v.get("more").and_then(|m| m.as_bool()) != Some(true) { break; }
            }
            Err(e) => return Ok(err(e)),
        }
    }
    Ok(ok(Value::Array(all)))
}

#[command]
pub async fn vndb_releases(vnId: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if vnId.trim().is_empty() { return Ok(err("Missing VNDB id")); }
    let client = get_http_client(&state);
    let url = format!("{VNDB_BASE}/release");
    let mut all: Vec<Value> = Vec::new();
    // Cap defensively at 10 pages (250 releases).
    for page in 1..=10 {
        let body = json!({
            "filters": ["vn", "=", ["id", "=", vnId.trim()]],
            "fields": VNDB_RELEASE_FIELDS,
            "results": 25,
            "page": page,
            "sort": "released",
        }).to_string();
        let opts = ProxyJsonOptions {
            method: Method::POST, headers: vndb_headers(), body: Some(body), http_error_prefix: "HTTP",
        };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => {
                if let Some(arr) = v.get("results").and_then(|r| r.as_array()) {
                    all.extend(arr.iter().cloned());
                }
                if v.get("more").and_then(|m| m.as_bool()) != Some(true) { break; }
            }
            Err(e) => return Ok(err(e)),
        }
    }
    Ok(ok(Value::Array(all)))
}

// ===================================================================
// Discogs — paginated collection reader with Retry-After handling.
// ===================================================================
#[command]
pub async fn discogs_collection(
    username: String, token: Option<String>,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    if username.trim().is_empty() { return Ok(err("Missing username")); }
    let client = get_http_client(&state);
    let auth = token.as_deref().map(str::trim).filter(|t| !t.is_empty()).map(|t| format!("Discogs token={t}"));

    let mut releases: Vec<Value> = Vec::new();
    const MAX_PAGES: u32 = 20;
    let mut page = 1u32;
    let mut pages = 1u32;

    while page <= MAX_PAGES.min(pages) {
        let url = format!(
            "https://api.discogs.com/users/{}/collection/folders/0/releases?per_page=100&page={page}",
            url_encode(username.trim())
        );
        let mut req = client.get(&url).header("User-Agent", OMNIO_UA).header("Accept", "application/json");
        if let Some(ref a) = auth {
            req = req.header("Authorization", a);
        }
        let resp = match req.send().await {
            Ok(r) => r,
            Err(e) => return Ok(err(describe_send_error(&url, &e))),
        };
        let status = resp.status().as_u16();
        if status == 401 {
            return Ok(err("Unauthorized — this collection is private. Add a Personal Access Token from your Discogs account (Settings → Developers)."));
        }
        if status == 404 {
            return Ok(err(format!("No collection found for user \"{}\".", username.trim())));
        }
        if status == 429 {
            let retry = resp.headers().get("retry-after")
                .and_then(|v| v.to_str().ok())
                .and_then(|s| s.parse::<u64>().ok())
                .unwrap_or(5);
            tokio::time::sleep(Duration::from_secs(retry)).await;
            continue;
        }
        if !resp.status().is_success() {
            return Ok(err(describe_http_failure("HTTP", resp).await));
        }
        let j: Value = match resp.json().await {
            Ok(v) => v,
            Err(e) => return Ok(err(e.to_string())),
        };
        if let Some(arr) = j.get("releases").and_then(|r| r.as_array()) {
            releases.extend(arr.iter().cloned());
        }
        pages = j.pointer("/pagination/pages").and_then(|p| p.as_u64()).unwrap_or(1) as u32;
        page += 1;
    }
    Ok(ok(json!({
        "releases": releases,
        "truncated": pages > MAX_PAGES,
        "totalPages": pages,
    })))
}

// ===================================================================
// lrclib.net — free lyrics API.
// ===================================================================
#[command]
pub async fn lrclib_track(
    trackName: String, artistName: String, albumName: Option<String>,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    if trackName.trim().is_empty() || artistName.trim().is_empty() {
        return Ok(err("Missing track or artist name"));
    }
    let mut pairs: Vec<(&str, &str)> = vec![
        ("track_name", trackName.trim()),
        ("artist_name", artistName.trim()),
    ];
    let album_trim: String;
    if let Some(a) = albumName.as_ref() {
        let t = a.trim();
        if !t.is_empty() {
            album_trim = t.to_string();
            pairs.push(("album_name", &album_trim));
            // Ownership dance because pairs holds &str.
        } else {
            album_trim = String::new();
        }
    } else {
        album_trim = String::new();
    }
    let _ = album_trim;  // suppress warning when we never append

    let url = format!("https://lrclib.net/api/get?{}", qs(&pairs));
    let client = get_http_client(&state);
    let resp = match client.get(&url)
        .header("Accept", "application/json")
        .header("User-Agent", OMNIO_UA)
        .send().await
    {
        Ok(r) => r,
        Err(e) => return Ok(err(describe_send_error(&url, &e))),
    };
    let status = resp.status().as_u16();
    if status == 404 { return Ok(err("No lyrics found on lrclib for this track.")); }
    if !resp.status().is_success() { return Ok(err(describe_http_failure("HTTP", resp).await)); }
    let j: Value = match resp.json().await {
        Ok(v) => v,
        Err(e) => return Ok(err(e.to_string())),
    };
    if j.get("instrumental").and_then(|b| b.as_bool()) == Some(true) {
        return Ok(ok(json!({ "lyrics": "[Instrumental]", "synced": false })));
    }
    let synced = j.get("syncedLyrics").and_then(|s| s.as_str());
    let plain = j.get("plainLyrics").and_then(|s| s.as_str());
    let (lyrics, is_synced) = match synced.filter(|s| !s.is_empty()) {
        Some(s) => (s.to_string(), true),
        None => match plain.filter(|s| !s.is_empty()) {
            Some(s) => (s.to_string(), false),
            None => return Ok(err("lrclib returned an empty result.")),
        },
    };
    Ok(ok(json!({ "lyrics": lyrics, "synced": is_synced })))
}

// ===================================================================
// AniDB — one HTTP request per AID, throttled to 2s. Response is XML;
// error envelopes come back as <error>...</error>.
// ===================================================================
#[command]
pub async fn anidb_anime(client: String, aid: Value, state: State<'_, AppState>) -> Result<Value, ()> {
    let clean_client = client.trim().to_string();
    if clean_client.is_empty() {
        return Ok(err("Register a client name at anidb.net/software/add and set it in Settings → Data → Integrations."));
    }
    let aid_str = match &aid {
        Value::Number(n) => n.to_string(),
        Value::String(s) => s.trim().to_string(),
        _ => String::new(),
    };
    let all_digits = !aid_str.is_empty() && aid_str.chars().all(|c| c.is_ascii_digit());
    if !all_digits { return Ok(err("AID must be a positive integer.")); }

    anidb_throttle().await;
    let query = qs(&[
        ("request", "anime"),
        ("client", &clean_client),
        ("clientver", "1"),
        ("protover", "1"),
        ("aid", &aid_str),
    ]);
    let url = format!("http://api.anidb.net:9001/httpapi?{query}");
    let http = get_http_client(&state);
    let resp = match http.get(&url)
        .header("Accept", "application/xml")
        .header("User-Agent", OMNIO_UA)
        .send().await
    {
        Ok(r) => r,
        Err(e) => return Ok(err(describe_send_error(&url, &e))),
    };
    if !resp.status().is_success() {
        return Ok(err(describe_http_failure("HTTP", resp).await));
    }
    // AniDB's HTTP API serves the anime XML gzip-compressed but
    // OMITS the Content-Encoding header, so reqwest's automatic
    // decompression never kicks in. We have to inflate the raw body
    // ourselves — try gzip (magic bytes 0x1f 0x8b) first, then
    // zlib-wrapped deflate (0x78 ..), and finally treat the bytes
    // as plain UTF-8 for the (rare) case where AniDB returns an
    // error envelope without compression.
    let bytes = match resp.bytes().await {
        Ok(b) => b,
        Err(e) => return Ok(err(e.to_string())),
    };
    use std::io::Read;
    let text = if bytes.len() >= 2 && bytes[0] == 0x1f && bytes[1] == 0x8b {
        // gzip
        let mut d = flate2::read::GzDecoder::new(&bytes[..]);
        let mut s = String::new();
        if let Err(e) = d.read_to_string(&mut s) {
            return Ok(err(format!("gzip decode: {e}")));
        }
        s
    } else if bytes.len() >= 2 && bytes[0] == 0x78 {
        // zlib-wrapped deflate
        let mut d = flate2::read::ZlibDecoder::new(&bytes[..]);
        let mut s = String::new();
        if let Err(e) = d.read_to_string(&mut s) {
            return Ok(err(format!("zlib decode: {e}")));
        }
        s
    } else {
        // Uncompressed — either an <error> envelope or a small ok
        // payload. Decode as UTF-8; lossy so weird bytes don't
        // panic the handler.
        String::from_utf8_lossy(&bytes).into_owned()
    };
    // AniDB returns errors as XML: <error>Banned</error>, etc.
    static ERR_RE: Lazy<regex::Regex> = Lazy::new(|| regex::Regex::new(r"(?is)<error[^>]*>(.*?)</error>").unwrap());
    if let Some(caps) = ERR_RE.captures(&text) {
        return Ok(err(caps[1].trim().to_string()));
    }
    Ok(ok(Value::String(text)))
}

// ===================================================================
// AniDB titles dump — offline title search.
//
// The HTTP API has no title-search endpoint on purpose, but AniDB
// publishes a full title dump (all AIDs + every title variant per
// AID) at http://anidb.net/api/anime-titles.xml.gz, updated daily,
// no rate limit, no client name required. We download it once, cache
// the decompressed XML in the app's data dir, and search it locally.
//
// Two commands:
//   - anidb_download_titles(): pull the dump, gunzip, write to disk,
//                              return { count, path }
//   - anidb_search_titles(query, limit): scan the cached XML for
//                              case-insensitive substring matches,
//                              return the top N candidates as
//                              [{aid, mainTitle, altTitles: [...]}]
// ===================================================================
// AniDB serves this file with hard-coded gzip and a User-Agent
// allowlist — the default reqwest UA gets a 403 and even our own
// project UA gets rejected. Every known-good client uses a
// browser-shaped UA; we match that for this ONE endpoint only. The
// rest of the AniDB API (rate-limited anime httpapi) keeps the
// project UA so we stay identifiable to the ratelimit / ban system.
// The URL is HTTPS because plain http redirects and reqwest drops
// custom headers on redirect chains that cross scheme.
const ANIDB_TITLES_URL: &str = "https://anidb.net/api/anime-titles.xml.gz";
const ANIDB_TITLES_UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
const ANIDB_TITLES_CACHE: &str = "anidb-titles.xml";

fn anidb_titles_cache_path() -> std::path::PathBuf {
    crate::paths::get().cache_dir.join(ANIDB_TITLES_CACHE)
}

#[command]
pub async fn anidb_download_titles(state: State<'_, AppState>) -> Result<Value, ()> {
    let http = get_http_client(&state);
    let resp = match http.get(ANIDB_TITLES_URL)
        .header("User-Agent", ANIDB_TITLES_UA)
        .header("Accept", "*/*")
        .header("Accept-Encoding", "gzip")
        .send().await
    {
        Ok(r) => r,
        Err(e) => return Ok(err(describe_send_error(ANIDB_TITLES_URL, &e))),
    };
    if !resp.status().is_success() {
        return Ok(err(describe_http_failure("HTTP", resp).await));
    }
    let bytes = match resp.bytes().await {
        Ok(b) => b,
        Err(e) => return Ok(err(e.to_string())),
    };
    // The dump ships gzip-compressed. Same magic-byte sniff as
    // anidb_anime — usually 0x1f 0x8b but we accept zlib too.
    use std::io::Read;
    let xml = if bytes.len() >= 2 && bytes[0] == 0x1f && bytes[1] == 0x8b {
        let mut d = flate2::read::GzDecoder::new(&bytes[..]);
        let mut s = String::new();
        if let Err(e) = d.read_to_string(&mut s) {
            return Ok(err(format!("gzip decode: {e}")));
        }
        s
    } else {
        String::from_utf8_lossy(&bytes).into_owned()
    };
    let path = anidb_titles_cache_path();
    if let Some(parent) = path.parent() {
        let _ = tokio::fs::create_dir_all(parent).await;
    }
    if let Err(e) = tokio::fs::write(&path, xml.as_bytes()).await {
        return Ok(err(format!("write cache: {e}")));
    }
    // Rough count of <anime> entries so the caller can show progress.
    let count = xml.matches("<anime ").count();
    Ok(ok(json!({ "count": count, "path": path.display().to_string() })))
}

#[command]
pub async fn anidb_search_titles(query: String, limit: Value) -> Result<Value, ()> {
    let q = query.trim().to_lowercase();
    if q.is_empty() { return Ok(ok(Value::Array(vec![]))); }
    let n = match &limit {
        Value::Number(n) => n.as_u64().unwrap_or(20).max(1).min(100) as usize,
        _ => 20,
    };
    let path = anidb_titles_cache_path();
    let xml = match tokio::fs::read_to_string(&path).await {
        Ok(s) => s,
        Err(_) => return Ok(err("Title cache not downloaded yet. Call anidb:download-titles first.")),
    };
    // The dump structure is:
    //   <anime aid="12345">
    //     <title xml:lang="x-jat" type="main">...</title>
    //     <title xml:lang="ja" type="official">...</title>
    //     ...
    //   </anime>
    // We stream-parse by iterating <anime ...> ... </anime> blocks with
    // regex — the file is 30-40 MB and full XML parsing would blow the
    // memory budget. Regex is fine because the shape is regular.
    static ANIME_RE: Lazy<regex::Regex> = Lazy::new(||
        regex::Regex::new(r#"(?s)<anime\s+aid="(\d+)"[^>]*>(.*?)</anime>"#).unwrap()
    );
    static TITLE_RE: Lazy<regex::Regex> = Lazy::new(||
        regex::Regex::new(r#"(?s)<title\s+xml:lang="([^"]+)"(?:\s+type="([^"]+)")?[^>]*>([^<]+)</title>"#).unwrap()
    );
    struct Match {
        aid: String,
        main: String,
        alts: Vec<String>,
        score: u32,
    }
    let mut hits: Vec<Match> = Vec::new();
    for cap in ANIME_RE.captures_iter(&xml) {
        let aid = cap[1].to_string();
        let body = &cap[2];
        let mut titles: Vec<(String, String)> = Vec::new();   // (type, text)
        let mut main = String::new();
        for tc in TITLE_RE.captures_iter(body) {
            let ttype = tc.get(2).map(|m| m.as_str().to_string()).unwrap_or_default();
            let text = tc[3].to_string();
            if ttype == "main" && main.is_empty() { main = text.clone(); }
            titles.push((ttype, text));
        }
        // Match: any title contains the query. Score higher for shorter
        // titles (more likely a direct hit) and for main / official types.
        let mut best_score: u32 = 0;
        for (ttype, text) in &titles {
            let lc = text.to_lowercase();
            if lc.contains(&q) {
                let mut s: u32 = 100;
                if lc == q { s += 1000; }
                if lc.starts_with(&q) { s += 500; }
                if ttype == "main" { s += 300; }
                if ttype == "official" { s += 100; }
                // shorter title wins ties
                let len = text.chars().count() as u32;
                s = s.saturating_add(200u32.saturating_sub(len.min(200)));
                if s > best_score { best_score = s; }
            }
        }
        if best_score > 0 {
            let alts: Vec<String> = titles.iter()
                .filter(|(t, txt)| t != "main" && *txt != main)
                .map(|(_, txt)| txt.clone())
                .take(4)
                .collect();
            hits.push(Match {
                aid,
                main: if main.is_empty() { titles.first().map(|(_, t)| t.clone()).unwrap_or_default() } else { main },
                alts,
                score: best_score,
            });
        }
        if hits.len() > n * 5 { break; }   // early exit; top N will still be within this pool
    }
    hits.sort_by(|a, b| b.score.cmp(&a.score));
    hits.truncate(n);
    let out: Vec<Value> = hits.into_iter().map(|h| json!({
        "aid": h.aid,
        "mainTitle": h.main,
        "altTitles": h.alts,
        "score": h.score,
    })).collect();
    Ok(ok(Value::Array(out)))
}

// ===================================================================
// PCGamingWiki — opensearch + wikitext parse for save/config paths.
// ===================================================================
const PCGW_BASE: &str = "https://www.pcgamingwiki.com/w/api.php";

#[command]
pub async fn pcgw_search(term: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if term.trim().is_empty() { return Ok(err("Missing search term")); }
    let url = format!(
        "{PCGW_BASE}?action=opensearch&format=json&search={}&limit=8&namespace=0",
        url_encode(term.trim())
    );
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions::default();
    let v = match proxy_json(&client, &url, opts).await {
        Ok(v) => v,
        Err(e) => return Ok(err(e)),
    };
    // OpenSearch shape: [term, titles[], descriptions[], urls[]]
    let arr = match v.as_array() {
        Some(a) if a.len() >= 4 => a,
        _ => return Ok(ok(json!([]))),
    };
    let titles = arr[1].as_array().cloned().unwrap_or_default();
    let urls = arr[3].as_array().cloned().unwrap_or_default();
    let mut out: Vec<Value> = Vec::with_capacity(titles.len());
    for (i, t) in titles.iter().enumerate() {
        let title = t.as_str().unwrap_or("").to_string();
        let u = urls.get(i).and_then(|v| v.as_str()).unwrap_or("").to_string();
        out.push(json!({ "title": title, "url": u }));
    }
    Ok(ok(Value::Array(out)))
}

// PCGW macro map — same as the TS PCGW_MACROS lookup.
fn pcgw_macro(key: &str) -> Option<&'static str> {
    Some(match key {
        "userprofile" => "%USERPROFILE%",
        "localappdata" => "%LOCALAPPDATA%",
        "appdata" => "%APPDATA%",
        "programdata" => "%PROGRAMDATA%",
        "programfiles" => "%PROGRAMFILES%",
        "programfilesx86" => "%PROGRAMFILES(X86)%",
        "windir" => "%WINDIR%",
        "systemroot" => "%SYSTEMROOT%",
        "public" => "%PUBLIC%",
        "hkcu" => "HKEY_CURRENT_USER",
        "hklm" => "HKEY_LOCAL_MACHINE",
        "wow64" => "Wow6432Node",
        "game" => "<path-to-game>",
        "steam" => "<Steam-folder>",
        "uid" => "<user-id>",
        "osxhome" | "linuxhome" => "~",
        "xdgdatahome" => "$XDG_DATA_HOME",
        "xdgconfighome" => "$XDG_CONFIG_HOME",
        _ => return None,
    })
}

// {{p|key}} / {{P|key}} → human-readable, plus a few decorative
// wrappers stripped. Same behavior as `resolvePcgwMacros` in the TS.
fn resolve_pcgw_macros(raw: &str) -> String {
    static P_RE: Lazy<regex::Regex> = Lazy::new(|| regex::Regex::new(r"(?i)\{\{p\|([^}|]+)(?:\|[^}]*)?\}\}").unwrap());
    static CODE_RE: Lazy<regex::Regex> = Lazy::new(|| regex::Regex::new(r"(?is)\{\{code\|([^}]+)\}\}").unwrap());
    static REF_RE: Lazy<regex::Regex> = Lazy::new(|| regex::Regex::new(r"(?is)<ref[^>]*>.*?</ref>").unwrap());
    static TAG_RE: Lazy<regex::Regex> = Lazy::new(|| regex::Regex::new(r"<[^>]+>").unwrap());
    static NOTE_RE: Lazy<regex::Regex> = Lazy::new(|| regex::Regex::new(r"(?i)\{\{Note[^}]*\}\}").unwrap());

    let out = P_RE.replace_all(raw, |caps: &regex::Captures| {
        let key = caps[1].trim().to_ascii_lowercase();
        match pcgw_macro(&key) {
            Some(s) => s.to_string(),
            None => format!("<{key}>"),
        }
    });
    let out = CODE_RE.replace_all(&out, "$1");
    let out = REF_RE.replace_all(&out, "");
    let out = TAG_RE.replace_all(&out, "");
    let out = NOTE_RE.replace_all(&out, "");
    out.trim().to_string()
}

fn normalize_os(raw: &str) -> String {
    // Collapse runs of whitespace to a single space.
    let mut out = String::with_capacity(raw.len());
    let mut in_ws = false;
    for c in raw.chars() {
        if c.is_whitespace() {
            if !in_ws { out.push(' '); }
            in_ws = true;
        } else {
            out.push(c);
            in_ws = false;
        }
    }
    out.trim().to_string()
}

#[command]
pub async fn pcgw_save_paths(pageName: String, state: State<'_, AppState>) -> Result<Value, ()> {
    if pageName.trim().is_empty() { return Ok(err("Missing page name")); }
    let query = qs(&[
        ("action", "parse"),
        ("format", "json"),
        ("page", &pageName),
        ("prop", "wikitext"),
        ("redirects", "1"),
    ]);
    let url = format!("{PCGW_BASE}?{query}");
    let client = get_http_client(&state);
    let resp = match client.get(&url).send().await {
        Ok(r) => r,
        Err(e) => return Ok(err(describe_send_error(&url, &e))),
    };
    if !resp.status().is_success() {
        return Ok(err(describe_http_failure("HTTP", resp).await));
    }
    let j: Value = match resp.json().await {
        Ok(v) => v,
        Err(e) => return Ok(err(e.to_string())),
    };
    if let Some(info) = j.pointer("/error/info").and_then(|v| v.as_str()) {
        return Ok(err(info.to_string()));
    }
    let wikitext = j.pointer("/parse/wikitext/*")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    // Nested-brace-aware parser — same walker as the TS side. Finds
    // {{Game data/saves|…}} / {{Game data/config|…}}, tracks {{ }}
    // depth, splits on the first top-level `|`.
    let bytes = wikitext.as_bytes();
    static OPENER_RE: Lazy<regex::Regex> = Lazy::new(|| regex::Regex::new(r"(?i)\{\{Game data/(saves|config)\|").unwrap());
    let mut rows: Vec<Value> = Vec::new();

    for m in OPENER_RE.find_iter(&wikitext) {
        // Which type? Look inside the captured group by re-running.
        let outer = &wikitext[m.start()..m.end()];
        let type_str = if outer.to_ascii_lowercase().contains("saves") { "Save" } else { "Config" };

        let mut i = m.end();
        let mut depth: i32 = 1;
        let start = i;
        while i < bytes.len() && depth > 0 {
            if i + 1 < bytes.len() && bytes[i] == b'{' && bytes[i + 1] == b'{' {
                depth += 1; i += 2; continue;
            }
            if i + 1 < bytes.len() && bytes[i] == b'}' && bytes[i + 1] == b'}' {
                depth -= 1; i += 2; continue;
            }
            i += 1;
        }
        if depth != 0 { continue; }  // unbalanced, skip

        // Body is bytes[start..i-2] (strip the closing `}}`). Split on
        // the FIRST top-level `|`.
        let body = &wikitext[start..i.saturating_sub(2)];
        let body_bytes = body.as_bytes();
        let mut pipe_at: Option<usize> = None;
        let mut d: i32 = 0;
        let mut k = 0;
        while k < body_bytes.len() {
            if k + 1 < body_bytes.len() && body_bytes[k] == b'{' && body_bytes[k + 1] == b'{' {
                d += 1; k += 2; continue;
            }
            if k + 1 < body_bytes.len() && body_bytes[k] == b'}' && body_bytes[k + 1] == b'}' {
                d -= 1; k += 2; continue;
            }
            if body_bytes[k] == b'|' && d == 0 {
                pipe_at = Some(k);
                break;
            }
            k += 1;
        }
        let Some(pipe) = pipe_at else { continue };
        let os = normalize_os(&body[..pipe]);
        let loc = resolve_pcgw_macros(&body[pipe + 1..]);
        if !loc.is_empty() {
            rows.push(json!({ "OS": os, "Type": type_str, "Location": loc }));
        }
    }

    let page_url = format!(
        "https://www.pcgamingwiki.com/wiki/{}",
        url_encode(&pageName.replace(' ', "_"))
    );
    Ok(ok(json!({ "pageName": pageName, "pageUrl": page_url, "rows": rows })))
}

// -- Last.fm -----------------------------------------------------------
//
// Only two commands so far:
//   - `lastfm_top_albums` fuels the bulk importer (map top albums from
//     the user's overall scrobbles onto their Music library).
//   - `lastfm_album_info` fuels the per-item lookup (userplaycount for
//     one specific artist+album). Not wired to a fetcher yet.
//
// Free API key required (last.fm/api/account/create — no auth flow,
// just a static key). The user-agent line matches what the client would
// naturally send.

const LASTFM_BASE: &str = "https://ws.audioscrobbler.com/2.0/";

#[command]
pub async fn lastfm_top_albums(
    apiKey: String,
    username: String,
    limit: u32,
    period: String,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    if apiKey.trim().is_empty() || username.trim().is_empty() {
        return Ok(err("Missing Last.fm API key or username"));
    }
    let capped = limit.clamp(1, 500);
    // Period vocab: overall / 7day / 1month / 3month / 6month / 12month.
    // Any unknown value falls back to overall so the caller never gets a
    // 400 that's caused by a typo in a settings dropdown.
    let p = match period.as_str() {
        "7day" | "1month" | "3month" | "6month" | "12month" => period,
        _ => "overall".to_string(),
    };
    let source = "lastfm-top-albums".to_string();
    let key = format!("{username}:{p}:{capped}");
    let result = cached_search(&state, &source, &key, || async {
        let query = qs(&[
            ("method", "user.gettopalbums"),
            ("user", username.trim()),
            ("api_key", apiKey.trim()),
            ("format", "json"),
            ("limit", &capped.to_string()),
            ("period", &p),
        ]);
        let url = format!("{LASTFM_BASE}?{query}");
        let client = get_http_client(&state);
        let opts = ProxyJsonOptions {
            method: Method::GET,
            headers: vec![("User-Agent", "Omnio/1.0 (+https://github.com/TonyMontania/Omnio)")],
            body: None,
            http_error_prefix: "Last.fm",
        };
        match proxy_json(&client, &url, opts).await {
            Ok(v) => {
                // Last.fm 200s with an error envelope on invalid keys —
                // surface it as an error instead of pretending success.
                if let Some(msg) = v.get("message").and_then(|m| m.as_str()) {
                    if v.get("error").is_some() {
                        return err(format!("Last.fm: {msg}"));
                    }
                }
                ok(v)
            }
            Err(e) => err(format!("Last.fm search: {e}")),
        }
    })
    .await;
    Ok(result)
}

#[command]
pub async fn lastfm_album_info(
    apiKey: String,
    username: String,
    artist: String,
    album: String,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    if apiKey.trim().is_empty() || artist.trim().is_empty() || album.trim().is_empty() {
        return Ok(err("Missing Last.fm API key, artist or album"));
    }
    let mut pairs = vec![
        ("method", "album.getinfo"),
        ("api_key", apiKey.trim()),
        ("artist", artist.trim()),
        ("album", album.trim()),
        ("format", "json"),
        ("autocorrect", "1"),
    ];
    if !username.trim().is_empty() {
        pairs.push(("username", username.trim()));
    }
    let url = format!("{LASTFM_BASE}?{}", qs(&pairs));
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::GET,
        headers: vec![("User-Agent", "Omnio/1.0 (+https://github.com/TonyMontania/Omnio)")],
        body: None,
        http_error_prefix: "Last.fm",
    };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => {
            if let Some(msg) = v.get("message").and_then(|m| m.as_str()) {
                if v.get("error").is_some() {
                    return Ok(err(format!("Last.fm: {msg}")));
                }
            }
            Ok(ok(v))
        }
        Err(e) => Ok(err(format!("Last.fm album.getinfo: {e}"))),
    }
}


// -- Artist images (Deezer + TheAudioDB) --------------------------------
//
// Last.fm stopped serving artist images through its API, so artist
// photos and banners come from two keyless sources instead:
//   - Deezer: square 1000×1000 photos, one per matching artist.
//   - TheAudioDB: photo, wide thumb, fanart backdrops and a banner.
//     `123` is its public free-tier key.

const DEEZER_BASE: &str = "https://api.deezer.com";
const AUDIODB_BASE: &str = "https://www.theaudiodb.com/api/v1/json/123";

fn json_headers() -> Vec<(&'static str, &'static str)> {
    vec![("User-Agent", OMNIO_UA), ("Accept", "application/json")]
}

fn artist_image(source: &str, kind: &str, url: &str, thumb: &str, artist: &str, detail: String) -> Value {
    json!({ "source": source, "kind": kind, "url": url, "thumb": thumb, "artist": artist, "detail": detail })
}

fn deezer_artist_images(data: &Value) -> Vec<Value> {
    let empty = Vec::new();
    data.get("data").and_then(|d| d.as_array()).unwrap_or(&empty).iter().filter_map(|a| {
        let url = a.get("picture_xl")?.as_str()?;
        if url.contains("/artist//") { return None; }
        let name = a.get("name").and_then(|v| v.as_str()).unwrap_or("");
        let thumb = a.get("picture_medium").and_then(|v| v.as_str()).unwrap_or(url);
        let fans = a.get("nb_fan").and_then(|v| v.as_u64()).unwrap_or(0);
        Some(artist_image("deezer", "photo", url, thumb, name, format!("{fans} fans")))
    }).collect()
}

fn audiodb_artist_images(data: &Value) -> Vec<Value> {
    const FIELDS: &[(&str, &str, &str)] = &[
        ("strArtistThumb", "photo", "Photo"),
        ("strArtistWideThumb", "wide", "Wide"),
        ("strArtistFanart", "fanart", "Fanart"),
        ("strArtistFanart2", "fanart", "Fanart"),
        ("strArtistFanart3", "fanart", "Fanart"),
        ("strArtistFanart4", "fanart", "Fanart"),
        ("strArtistBanner", "banner", "Banner"),
    ];
    let empty = Vec::new();
    let mut out = Vec::new();
    for a in data.get("artists").and_then(|d| d.as_array()).unwrap_or(&empty) {
        let name = a.get("strArtist").and_then(|v| v.as_str()).unwrap_or("");
        for (field, kind, label) in FIELDS {
            if let Some(url) = a.get(*field).and_then(|v| v.as_str()).filter(|s| !s.is_empty()) {
                out.push(artist_image("theaudiodb", kind, url, &format!("{url}/preview"), name, (*label).to_string()));
            }
        }
    }
    out
}

#[command]
pub async fn artist_images_search(name: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let term = name.trim().to_string();
    if term.is_empty() { return Ok(err("Missing artist name")); }
    let result = cached_search(&state, "artist-images", &term, || async {
        let client = get_http_client(&state);
        let deezer_url = format!("{DEEZER_BASE}/search/artist?q={}&limit=20", url_encode(&term));
        let audiodb_url = format!("{AUDIODB_BASE}/search.php?s={}", url_encode(&term));
        let opts = || ProxyJsonOptions { method: Method::GET, headers: json_headers(), body: None, http_error_prefix: "HTTP" };
        let (deezer, audiodb) = tokio::join!(
            proxy_json(&client, &deezer_url, opts()),
            proxy_json(&client, &audiodb_url, opts()),
        );
        if let (Err(a), Err(b)) = (&deezer, &audiodb) {
            return err(format!("Deezer: {a} · TheAudioDB: {b}"));
        }
        let mut images = deezer.map(|v| deezer_artist_images(&v)).unwrap_or_default();
        images.extend(audiodb.map(|v| audiodb_artist_images(&v)).unwrap_or_default());
        ok(Value::Array(images))
    })
    .await;
    Ok(result)
}

// ===================================================================
// Steam achievements — names, descriptions and icons in the requested
// language (Steam serves English where a game has no translation) from
// the public community page, plus each one's global unlock rate. No key.
// ===================================================================
const STEAM_ACH_ICON_BASE: &str = "https://shared.akamai.steamstatic.com/community_assets/images/apps";

/// Finds the object holding the achievement groups inside the page data.
/// Parts of that data are JSON stored as strings, so those are opened too.
fn find_achievement_groups(v: &Value) -> Option<Value> {
    match v {
        Value::Object(map) => {
            let has_groups = map.get("groups").and_then(Value::as_array)
                .is_some_and(|g| g.iter().any(|x| x.get("achievements").is_some()));
            if has_groups { return Some(v.clone()) }
            map.values().find_map(find_achievement_groups)
        }
        Value::Array(list) => list.iter().find_map(find_achievement_groups),
        Value::String(text) if text.starts_with(['{', '[']) && text.contains("\"groups\"") => {
            serde_json::from_str::<Value>(text).ok().as_ref().and_then(find_achievement_groups)
        }
        _ => None,
    }
}

/// Reads the achievements out of the community page's embedded data
/// (`<script id="valve-ssr-data">`). Returns them with the language the
/// page was asked for.
fn parse_steam_achievements(html: &str, appid: u32) -> Option<(Vec<Value>, String)> {
    let tag = html.find("id=\"valve-ssr-data\"")?;
    let body_start = tag + html[tag..].find('>')? + 1;
    let body_end = body_start + html[body_start..].find("</script>")?;
    let outer: Value = serde_json::from_str(&html[body_start..body_end]).ok()?;
    let data = find_achievement_groups(&outer)?;
    let icon = |file: Option<&str>| file.filter(|f| !f.is_empty()).map(|f| format!("{STEAM_ACH_ICON_BASE}/{appid}/{f}"));
    // Developers can file achievements under groups, one per DLC; the
    // base game's group has no DLC app id.
    let list = data.get("groups")?.as_array()?.iter()
        .flat_map(|g| {
            let dlc = g.get("dlcappid").and_then(Value::as_u64).unwrap_or(0);
            let group = g.get("name").and_then(Value::as_str).unwrap_or_default().to_string();
            g.get("achievements").and_then(Value::as_array).cloned().unwrap_or_default()
                .into_iter().map(move |a| (a, dlc, group.clone()))
        })
        .filter(|(a, _, _)| !a.get("archived").and_then(Value::as_bool).unwrap_or(false))
        .map(|(a, dlc, group)| json!({
            "apiName": a.get("api_name").and_then(Value::as_str).unwrap_or_default(),
            "name": a.get("name").and_then(Value::as_str).unwrap_or_default(),
            "description": a.get("description").and_then(Value::as_str).unwrap_or_default(),
            "hidden": a.get("hidden").and_then(Value::as_bool).unwrap_or(false),
            "icon": icon(a.get("icon_achieved").and_then(Value::as_str)),
            "iconLocked": icon(a.get("icon_unachieved").and_then(Value::as_str)),
            "dlcAppId": dlc,
            "group": if dlc > 0 && !group.is_empty() { Some(group) } else { None },
        }))
        .collect::<Vec<_>>();
    let language = data.get("language").and_then(Value::as_str).unwrap_or("english").to_string();
    Some((list, language))
}

#[command]
pub async fn steam_achievements(appid: u32, language: String, state: State<'_, AppState>) -> Result<Value, ()> {
    // Steam language names are plain lowercase words ("spanish", "latam").
    let lang = if !language.is_empty() && language.chars().all(|c| c.is_ascii_lowercase()) { language } else { "english".into() };
    let client = get_http_client(&state);
    let page = format!("https://steamcommunity.com/achievements/{appid}?l={lang}");
    let html = match client.get(&page).header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)").send().await {
        Ok(r) if r.status().is_success() => r.text().await.unwrap_or_default(),
        Ok(r) => return Ok(err(describe_http_failure("HTTP", r).await)),
        Err(e) => return Ok(err(describe_send_error(&page, &e))),
    };
    let Some((mut list, served)) = parse_steam_achievements(&html, appid) else {
        return Ok(err("This game has no achievements on Steam."));
    };
    // DLC groups without a name of their own take the DLC's store name.
    let mut dlc_names: std::collections::HashMap<u64, String> = std::collections::HashMap::new();
    for a in list.iter() {
        let dlc = a.get("dlcAppId").and_then(Value::as_u64).unwrap_or(0);
        if dlc == 0 || a.get("group").is_some_and(|g| !g.is_null()) || dlc_names.contains_key(&dlc) { continue }
        let url = format!("https://store.steampowered.com/api/appdetails?appids={dlc}&filters=basic&l={lang}");
        let name = match client.get(&url).send().await {
            Ok(resp) => resp.json::<Value>().await.ok()
                .and_then(|v| v.pointer(&format!("/{dlc}/data/name")).and_then(Value::as_str).map(String::from)),
            Err(_) => None,
        };
        dlc_names.insert(dlc, name.unwrap_or_else(|| format!("DLC {dlc}")));
    }
    for a in list.iter_mut() {
        let dlc = a.get("dlcAppId").and_then(Value::as_u64).unwrap_or(0);
        if let Some(name) = dlc_names.get(&dlc) { a["group"] = json!(name) }
    }
    // Global unlock rates are optional: the list is still useful without them.
    let rates_url = format!("https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid={appid}");
    if let Ok(resp) = client.get(&rates_url).send().await {
        if let Ok(body) = resp.json::<Value>().await {
            let rates = body.pointer("/achievementpercentages/achievements").and_then(Value::as_array).cloned().unwrap_or_default();
            for a in list.iter_mut() {
                let api = a.get("apiName").and_then(Value::as_str).unwrap_or_default().to_string();
                let pct = rates.iter().find(|r| r.get("name").and_then(Value::as_str) == Some(api.as_str()))
                    .and_then(|r| r.get("percent"))
                    .and_then(|p| p.as_f64().or_else(|| p.as_str().and_then(|s| s.parse().ok())));
                if let Some(pct) = pct { a["percent"] = json!(pct) }
            }
        }
    }
    Ok(ok(json!({ "language": served, "achievements": list })))
}

// ===================================================================
// Player progress: which achievements someone unlocked, and when.
// Steam needs the player's own Web API key (free) and a public "game
// details" setting; RetroAchievements needs a username + web API key.
// ===================================================================

/// SteamID64 from a profile URL, a 17-digit id or a custom (vanity) name.
async fn resolve_steam_id(client: &reqwest::Client, key: &str, profile: &str) -> Result<String, String> {
    let p = profile.trim().trim_end_matches('/');
    if p.len() == 17 && p.chars().all(|c| c.is_ascii_digit()) {
        return Ok(p.to_string());
    }
    if let Some(caps) = regex::Regex::new(r"(?i)steamcommunity\.com/profiles/(\d{17})").unwrap().captures(p) {
        return Ok(caps[1].to_string());
    }
    let vanity = regex::Regex::new(r"(?i)steamcommunity\.com/id/([^/?#]+)").unwrap()
        .captures(p).map(|c| c[1].to_string()).unwrap_or_else(|| p.to_string());
    let url = format!("https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?key={}&vanityurl={}", url_encode(key), url_encode(&vanity));
    let body: Value = client.get(&url).send().await.map_err(|e| e.to_string())?
        .json().await.map_err(|e| e.to_string())?;
    match body.pointer("/response/steamid").and_then(Value::as_str) {
        Some(id) => Ok(id.to_string()),
        None => Err("Steam profile not found".into()),
    }
}

#[command]
pub async fn steam_player_achievements(key: String, profile: String, appid: u32, state: State<'_, AppState>) -> Result<Value, ()> {
    if key.trim().is_empty() || profile.trim().is_empty() { return Ok(err("missing-account")); }
    let client = get_http_client(&state);
    let steam_id = match resolve_steam_id(&client, key.trim(), &profile).await {
        Ok(id) => id,
        Err(e) => return Ok(err(e)),
    };
    let url = format!(
        "https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v1/?key={}&steamid={steam_id}&appid={appid}",
        url_encode(key.trim())
    );
    let resp = match client.get(&url).send().await {
        Ok(r) => r,
        Err(e) => return Ok(err(describe_send_error(&url, &e))),
    };
    let status = resp.status();
    let body: Value = resp.json().await.unwrap_or(Value::Null);
    if let Some(e) = body.pointer("/playerstats/error").and_then(Value::as_str) {
        // "Profile is not public", "Requested app has no stats", …
        return Ok(err(e));
    }
    if status == reqwest::StatusCode::FORBIDDEN || status == reqwest::StatusCode::UNAUTHORIZED {
        return Ok(err("invalid-key"));
    }
    let list = body.pointer("/playerstats/achievements").and_then(Value::as_array).cloned().unwrap_or_default();
    let unlocks: Vec<Value> = list.iter().map(|a| json!({
        "apiName": a.get("apiname").and_then(Value::as_str).unwrap_or_default(),
        "achieved": a.get("achieved").and_then(Value::as_u64).unwrap_or(0) == 1,
        "unlockTime": a.get("unlocktime").and_then(Value::as_u64).unwrap_or(0),
    })).collect();
    Ok(ok(json!({ "unlocks": unlocks })))
}

/// "2024-03-02 18:04:11" (UTC, as RetroAchievements writes it) → RFC 3339.
fn ra_date(v: Option<&Value>) -> Option<String> {
    let s = v?.as_str()?.trim();
    if s.len() < 19 { return None }
    Some(format!("{}T{}Z", &s[..10], &s[11..19]))
}

#[command]
pub async fn ra_game_progress(user: String, key: String, game: u32, state: State<'_, AppState>) -> Result<Value, ()> {
    if user.trim().is_empty() || key.trim().is_empty() { return Ok(err("missing-account")); }
    let client = get_http_client(&state);
    let url = format!(
        "https://retroachievements.org/API/API_GetGameInfoAndUserProgress.php?u={}&y={}&g={game}",
        url_encode(user.trim()), url_encode(key.trim())
    );
    let resp = match client.get(&url).header("User-Agent", OMNIO_UA).send().await {
        Ok(r) => r,
        Err(e) => return Ok(err(describe_send_error(&url, &e))),
    };
    if resp.status() == reqwest::StatusCode::UNAUTHORIZED || resp.status() == reqwest::StatusCode::FORBIDDEN {
        return Ok(err("invalid-key"));
    }
    let body: Value = match resp.json().await {
        Ok(v) => v,
        Err(e) => return Ok(err(e.to_string())),
    };
    let players = body.get("NumDistinctPlayers").and_then(Value::as_f64).filter(|n| *n > 0.0);
    let mut list: Vec<(i64, Value)> = body.get("Achievements").and_then(Value::as_object)
        .map(|m| m.values().cloned().collect::<Vec<_>>()).unwrap_or_default()
        .into_iter().map(|a| {
            let id = a.get("ID").and_then(Value::as_i64).unwrap_or(0);
            let badge = a.get("BadgeName").and_then(Value::as_str).unwrap_or_default();
            let awarded = a.get("NumAwarded").and_then(Value::as_f64);
            // Hardcore unlocks are the stricter record; fall back to softcore.
            let earned = ra_date(a.get("DateEarnedHardcore")).or_else(|| ra_date(a.get("DateEarned")));
            let order = a.get("DisplayOrder").and_then(Value::as_i64).unwrap_or(id);
            (order, json!({
                "apiName": format!("ra:{game}:{id}"),
                "name": a.get("Title").and_then(Value::as_str).unwrap_or_default(),
                "description": a.get("Description").and_then(Value::as_str).unwrap_or_default(),
                "hidden": false,
                "icon": if badge.is_empty() { Value::Null } else { json!(format!("https://media.retroachievements.org/Badge/{badge}.png")) },
                "iconLocked": if badge.is_empty() { Value::Null } else { json!(format!("https://media.retroachievements.org/Badge/{badge}_lock.png")) },
                "percent": match (awarded, players) { (Some(a), Some(p)) => json!(a / p * 100.0), _ => Value::Null },
                "unlockedAt": earned,
            }))
        }).collect();
    if list.is_empty() {
        return Ok(err("This game has no achievements on RetroAchievements."));
    }
    list.sort_by_key(|(order, _)| *order);
    Ok(ok(json!({
        "title": body.get("Title").and_then(Value::as_str).unwrap_or_default(),
        "achievements": list.into_iter().map(|(_, v)| v).collect::<Vec<_>>(),
    })))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ra_dates_become_rfc3339() {
        assert_eq!(ra_date(Some(&json!("2024-03-02 18:04:11"))).as_deref(), Some("2024-03-02T18:04:11Z"));
        assert_eq!(ra_date(Some(&json!(""))), None);
        assert_eq!(ra_date(None), None);
    }

    #[test]
    fn steam_achievements_parse_embedded_data() {
        let inner = json!({ "appid": 10, "language": "spanish", "groups": [
            { "id": 0, "achievements": [
                { "api_name": "A", "name": "Afortunado", "description": "Primer amuleto", "hidden": false, "archived": false, "icon_achieved": "a.jpg", "icon_unachieved": "b.jpg" },
                { "api_name": "OLD", "name": "Gone", "archived": true },
            ] },
            { "id": 1, "name": "Expansion", "dlcappid": 99, "achievements": [ { "api_name": "D", "name": "DLC", "hidden": true, "icon_achieved": "" } ] },
        ] }).to_string();
        let query_data = json!({ "queries": [{ "state": { "data": serde_json::from_str::<Value>(&inner).unwrap() } }] }).to_string();
        let outer = json!({ "route": "/achievements/:appid", "renderContext": { "queryData": query_data } }).to_string();
        let html = format!("<html><script type=\"application/json\" id=\"valve-ssr-data\" nonce=\"x\">{outer}</script></html>");
        let (list, lang) = parse_steam_achievements(&html, 10).unwrap();
        assert_eq!(lang, "spanish");
        assert_eq!(list.len(), 2);
        assert_eq!(list[0]["name"], "Afortunado");
        assert_eq!(list[0]["icon"], format!("{STEAM_ACH_ICON_BASE}/10/a.jpg"));
        assert_eq!(list[1]["hidden"], true);
        assert!(list[1]["icon"].is_null());
        assert!(list[0]["group"].is_null());
        assert_eq!(list[1]["group"], "Expansion");
        assert_eq!(list[1]["dlcAppId"], 99);
        assert!(parse_steam_achievements("<html></html>", 10).is_none());
    }

    #[test]
    fn artist_images_parse_both_sources() {
        let deezer = json!({ "data": [
            { "name": "Radiohead", "nb_fan": 4104393, "picture_xl": "https://cdn/x/1000.jpg", "picture_medium": "https://cdn/x/250.jpg" },
            { "name": "No Photo", "nb_fan": 1, "picture_xl": "https://cdn-images.dzcdn.net/images/artist//1000x1000.jpg" }
        ]});
        let d = deezer_artist_images(&deezer);
        assert_eq!(d.len(), 1);
        assert_eq!(d[0]["kind"], "photo");
        assert_eq!(d[0]["thumb"], "https://cdn/x/250.jpg");
        assert_eq!(d[0]["detail"], "4104393 fans");

        let audiodb = json!({ "artists": [{
            "strArtist": "Radiohead",
            "strArtistThumb": "https://r2/thumb.jpg",
            "strArtistFanart": "https://r2/fan.jpg",
            "strArtistFanart2": "",
            "strArtistBanner": "https://r2/banner.jpg"
        }]});
        let a = audiodb_artist_images(&audiodb);
        let kinds: Vec<&str> = a.iter().map(|v| v["kind"].as_str().unwrap()).collect();
        assert_eq!(kinds, ["photo", "fanart", "banner"]);
        assert_eq!(a[1]["thumb"], "https://r2/fan.jpg/preview");
        assert!(audiodb_artist_images(&json!({ "artists": null })).is_empty());
    }


    #[test]
    fn url_encode_matches_js() {
        // JS: encodeURIComponent("a b/c?d") === "a%20b%2Fc%3Fd"
        assert_eq!(url_encode("a b/c?d"), "a%20b%2Fc%3Fd");
        assert_eq!(url_encode("Metal Gear Solid"), "Metal%20Gear%20Solid");
        assert_eq!(url_encode("normal-text_1.txt"), "normal-text_1.txt");
    }

    #[test]
    fn qs_builds_urlencoded_pairs() {
        let s = qs(&[("q", "hi there"), ("limit", "15")]);
        assert_eq!(s, "q=hi%20there&limit=15");
    }

    #[test]
    fn ok_and_err_envelopes() {
        assert_eq!(ok(json!(42)), json!({ "ok": true, "data": 42 }));
        assert_eq!(err("nope"), json!({ "ok": false, "error": "nope" }));
    }

    #[test]
    fn pcgw_macro_lookup() {
        assert_eq!(pcgw_macro("userprofile"), Some("%USERPROFILE%"));
        assert_eq!(pcgw_macro("localappdata"), Some("%LOCALAPPDATA%"));
        assert_eq!(pcgw_macro("nonexistent"), None);
    }

    #[test]
    fn resolve_pcgw_macros_walks_templates() {
        let raw = "{{p|userprofile}}\\Documents\\My Games\\{{code|MGS3}}<ref>ok</ref>";
        let out = resolve_pcgw_macros(raw);
        assert_eq!(out, "%USERPROFILE%\\Documents\\My Games\\MGS3");
    }

    #[test]
    fn normalize_os_collapses_whitespace() {
        assert_eq!(normalize_os("  Steam   Play  (Linux) "), "Steam Play (Linux)");
    }

    #[test]
    fn cv_soft_error_recognizes_error() {
        assert_eq!(cv_soft_error(&json!({ "error": "OK" })), None);
        assert_eq!(cv_soft_error(&json!({ "error": "Invalid API Key" })), Some("Invalid API Key".to_string()));
        assert_eq!(cv_soft_error(&json!({})), None);
    }

    #[test]
    fn md_soft_error_recognizes_error() {
        let v = json!({ "result": "error", "errors": [{ "detail": "missing" }] });
        assert_eq!(md_soft_error(&v), Some("missing".to_string()));
        assert_eq!(md_soft_error(&json!({ "result": "ok" })), None);
    }
}

// MangaUpdates: series matching a title, then the latest chapter of one.
// Their API asks for no key; both answers are trimmed to what the
// chapter check reads.
const MANGAUPDATES_API: &str = "https://api.mangaupdates.com/v1";

#[command]
pub async fn mangaupdates_search(title: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let term = title.trim();
    if term.is_empty() { return Ok(err("Missing search term")); }
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::POST,
        headers: vec![("Content-Type", "application/json"), ("Accept", "application/json"), ("User-Agent", OMNIO_UA)],
        body: Some(json!({ "search": term, "perpage": 15 }).to_string()),
        http_error_prefix: "MangaUpdates",
    };
    match proxy_json(&client, &format!("{MANGAUPDATES_API}/series/search"), opts).await {
        Ok(v) => {
            let hits: Vec<Value> = v.get("results").and_then(|r| r.as_array()).map(|list| list.iter().filter_map(|r| {
                let rec = r.get("record")?;
                Some(json!({
                    "id": rec.get("series_id")?,
                    "title": rec.get("title").cloned().unwrap_or(Value::Null),
                    "hit": r.get("hit_title").cloned().unwrap_or(Value::Null),
                    "type": rec.get("type").cloned().unwrap_or(Value::Null),
                    "year": rec.get("year").cloned().unwrap_or(Value::Null),
                }))
            }).collect()).unwrap_or_default();
            Ok(ok(Value::Array(hits)))
        }
        Err(e) => Ok(err(e)),
    }
}

#[command]
pub async fn mangaupdates_series(id: i64, state: State<'_, AppState>) -> Result<Value, ()> {
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::GET,
        headers: vec![("Accept", "application/json"), ("User-Agent", OMNIO_UA)],
        body: None,
        http_error_prefix: "MangaUpdates",
    };
    match proxy_json(&client, &format!("{MANGAUPDATES_API}/series/{id}"), opts).await {
        Ok(v) => Ok(ok(json!({
            "id": id,
            "latestChapter": v.get("latest_chapter").cloned().unwrap_or(Value::Null),
            "completed": v.get("completed").cloned().unwrap_or(Value::Null),
            "url": v.get("url").cloned().unwrap_or(Value::Null),
            "publishers": v.get("publishers").cloned().unwrap_or(Value::Null),
        }))),
        Err(e) => Ok(err(e)),
    }
}

// OMDb: IMDb, Rotten Tomatoes and Metacritic scores of a movie or series,
// by IMDb id when known, else by title and year. Needs the user's key.
#[command]
pub async fn omdb_ratings(
    apiKey: String, imdbId: Option<String>, title: Option<String>, year: Option<String>, kind: String,
    state: State<'_, AppState>,
) -> Result<Value, ()> {
    let key = apiKey.trim();
    if key.is_empty() { return Ok(err("Missing API key")); }
    let kind = if kind == "series" { "series" } else { "movie" };
    let lookup = match (imdbId.as_deref().map(str::trim).filter(|s| !s.is_empty()), title.as_deref().map(str::trim).filter(|s| !s.is_empty())) {
        (Some(id), _) => format!("i={}", url_encode(id)),
        (None, Some(t)) => {
            let y = year.as_deref().map(str::trim).filter(|y| y.len() == 4).map(|y| format!("&y={y}")).unwrap_or_default();
            format!("t={}&type={kind}{y}", url_encode(t))
        }
        _ => return Ok(err("Missing title")),
    };
    let url = format!("https://www.omdbapi.com/?apikey={}&{lookup}", url_encode(key));
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions { http_error_prefix: "OMDb", ..ProxyJsonOptions::default() };
    match proxy_json(&client, &url, opts).await {
        Ok(v) if v.get("Response").and_then(|r| r.as_str()) == Some("False") => {
            let msg = v.get("Error").and_then(|e| e.as_str()).unwrap_or("Not found");
            // "Movie not found!" is an answer, not a failure: the title just isn't there.
            if msg.to_ascii_lowercase().contains("not found") { Ok(ok(Value::Null)) } else { Ok(err(msg)) }
        }
        Ok(v) => Ok(ok(json!({
            "imdbId": v.get("imdbID").cloned().unwrap_or(Value::Null),
            "imdbRating": v.get("imdbRating").cloned().unwrap_or(Value::Null),
            "metascore": v.get("Metascore").cloned().unwrap_or(Value::Null),
            "ratings": v.get("Ratings").cloned().unwrap_or(json!([])),
        }))),
        Err(e) => Ok(err(e)),
    }
}

// A TMDb collection ("The Lord of the Rings Collection") by name, with
// every movie in it. The name usually comes from a movie's franchise,
// which the TMDb fetcher fills from the same collection.
#[command]
pub async fn tmdb_collection(apiKey: String, name: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let term = name.trim().to_string();
    if apiKey.is_empty() || term.is_empty() {
        return Ok(err("Missing API key or name"));
    }
    let result = cached_search(&state, "tmdb:collection", &term, || async {
        let client = get_http_client(&state);
        let url = format!("{TMDB_BASE}/search/collection?api_key={}&query={}", url_encode(&apiKey), url_encode(&term));
        let found = match proxy_json(&client, &url, ProxyJsonOptions::default()).await {
            Ok(v) => v,
            Err(e) => return err(e),
        };
        let results = found.get("results").and_then(|r| r.as_array()).cloned().unwrap_or_default();
        let wanted = term.to_lowercase();
        let pick = results.iter()
            .find(|r| r.get("name").and_then(|n| n.as_str()).map(|n| n.to_lowercase() == wanted).unwrap_or(false))
            .or_else(|| results.first());
        let Some(id) = pick.and_then(|p| p.get("id")).and_then(|i| i.as_i64()) else { return ok(Value::Null) };
        let url = format!("{TMDB_BASE}/collection/{id}?api_key={}", url_encode(&apiKey));
        match proxy_json(&client, &url, ProxyJsonOptions::default()).await {
            Ok(v) => {
                let parts: Vec<Value> = v.get("parts").and_then(|p| p.as_array()).map(|list| list.iter().map(|p| json!({
                    "id": p.get("id").cloned().unwrap_or(Value::Null),
                    "title": p.get("title").cloned().unwrap_or(Value::Null),
                    "releaseDate": p.get("release_date").cloned().unwrap_or(Value::Null),
                    "posterPath": p.get("poster_path").cloned().unwrap_or(Value::Null),
                    "overview": p.get("overview").cloned().unwrap_or(Value::Null),
                })).collect()).unwrap_or_default();
                ok(json!({ "id": id, "name": v.get("name").cloned().unwrap_or(Value::Null), "parts": parts }))
            }
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

// Where a movie or show can be watched, per country, from TMDb (data by
// JustWatch). Found by TMDb id when the item has one, otherwise by title.
#[command]
pub async fn tmdb_watch_providers(apiKey: String, kind: String, id: Option<i64>, title: String, year: Option<String>, state: State<'_, AppState>) -> Result<Value, ()> {
    let key = apiKey.trim().to_string();
    let kind = if kind == "tv" { "tv" } else { "movie" };
    if key.is_empty() { return Ok(err("Missing API key")); }
    let client = get_http_client(&state);
    let id = match id.filter(|i| *i > 0) {
        Some(i) => i,
        None => {
            let term = title.trim();
            if term.is_empty() { return Ok(err("Missing title")); }
            let year_param = match year.as_deref().map(str::trim).filter(|y| y.len() == 4) {
                Some(y) if kind == "movie" => format!("&year={y}"),
                Some(y) => format!("&first_air_date_year={y}"),
                None => String::new(),
            };
            let url = format!("{TMDB_BASE}/search/{kind}?api_key={}&query={}&include_adult=false{year_param}", url_encode(&key), url_encode(term));
            match proxy_json(&client, &url, ProxyJsonOptions::default()).await {
                Ok(v) => match v.get("results").and_then(|r| r.as_array()).and_then(|r| r.first()).and_then(|r| r.get("id")).and_then(|i| i.as_i64()) {
                    Some(i) => i,
                    None => return Ok(ok(Value::Null)),
                },
                Err(e) => return Ok(err(e)),
            }
        }
    };
    let url = format!("{TMDB_BASE}/{kind}/{id}/watch/providers?api_key={}", url_encode(&key));
    match proxy_json(&client, &url, ProxyJsonOptions::default()).await {
        Ok(v) => Ok(ok(json!({ "tmdbId": id, "results": v.get("results").cloned().unwrap_or(json!({})) }))),
        Err(e) => Ok(err(e)),
    }
}

/// Picks the person a name search meant: an exact name match in the
/// wanted department first, then any exact match, then the first result.
fn pick_person<'a>(results: &'a [Value], name: &str, department: &str) -> Option<&'a Value> {
    let wanted = name.trim().to_lowercase();
    let same = |r: &&Value| r["name"].as_str().map(|n| n.to_lowercase() == wanted).unwrap_or(false);
    results
        .iter()
        .find(|r| same(r) && r["known_for_department"].as_str() == Some(department))
        .or_else(|| results.iter().find(same))
        .or_else(|| results.first())
}

/// A person's movies as `{ id, title, originalTitle, releaseDate, posterPath, overview }`:
/// the ones they directed, or the ones they acted in (without uncredited
/// bits, appearances as themselves, or direct-to-video extras).
fn person_movies(credits: &Value, role: &str) -> Vec<Value> {
    let list = if role == "director" { &credits["crew"] } else { &credits["cast"] };
    let mut seen = std::collections::HashSet::new();
    list.as_array()
        .map(|l| l.as_slice())
        .unwrap_or_default()
        .iter()
        .filter(|c| {
            if role == "director" {
                return c["job"].as_str() == Some("Director");
            }
            let character = c["character"].as_str().unwrap_or_default().to_lowercase();
            c["video"].as_bool() != Some(true)
                && !character.contains("uncredited")
                && !["himself", "herself", "self", "themselves"].iter().any(|w| character.split(|ch: char| !ch.is_alphanumeric()).any(|p| p == *w))
        })
        .filter(|c| c["id"].as_i64().is_some_and(|id| seen.insert(id)))
        .map(|c| json!({
            "id": c["id"],
            "title": c["title"],
            "originalTitle": c["original_title"],
            "releaseDate": c["release_date"],
            "posterPath": c["poster_path"],
            "overview": c["overview"],
        }))
        .collect()
}

// The movies a director made or an actor appeared in, from TMDb, found
// by the person's name. `{ ok, data: { id, name, profilePath, parts } | null }`.
#[command]
#[allow(non_snake_case)]
pub async fn tmdb_person_movies(apiKey: String, name: String, role: String, language: Option<String>, state: State<'_, AppState>) -> Result<Value, ()> {
    let term = name.trim().to_string();
    let key = apiKey.trim().to_string();
    if key.is_empty() || term.is_empty() {
        return Ok(err("Missing API key or name"));
    }
    let role = if role == "director" { "director" } else { "actor" };
    // Titles in the player's language, so they match the library's.
    let lang = language.as_deref().map(str::trim).filter(|l| !l.is_empty() && l.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')).unwrap_or("en").to_string();
    let cache_key = format!("{role}|{lang}|{term}");
    let result = cached_search(&state, "tmdb:person-movies", &cache_key, || async {
        let client = get_http_client(&state);
        let url = format!("{TMDB_BASE}/search/person?api_key={}&query={}&include_adult=false", url_encode(&key), url_encode(&term));
        let found = match proxy_json(&client, &url, ProxyJsonOptions::default()).await {
            Ok(v) => v,
            Err(e) => return err(e),
        };
        let results = found["results"].as_array().cloned().unwrap_or_default();
        let department = if role == "director" { "Directing" } else { "Acting" };
        let Some(person) = pick_person(&results, &term, department) else { return ok(Value::Null) };
        let Some(id) = person["id"].as_i64() else { return ok(Value::Null) };
        let url = format!("{TMDB_BASE}/person/{id}/movie_credits?api_key={}&language={lang}", url_encode(&key));
        match proxy_json(&client, &url, ProxyJsonOptions::default()).await {
            Ok(v) => ok(json!({
                "id": id,
                "name": person["name"],
                "profilePath": person["profile_path"],
                "parts": person_movies(&v, role),
            })),
            Err(e) => err(e),
        }
    })
    .await;
    Ok(result)
}

#[cfg(test)]
mod person_tests {
    use super::*;

    #[test]
    fn picks_the_person_in_the_right_department() {
        let results = vec![
            json!({ "id": 1, "name": "John Smith", "known_for_department": "Acting" }),
            json!({ "id": 2, "name": "John Smith", "known_for_department": "Directing" }),
        ];
        assert_eq!(pick_person(&results, "john smith", "Directing").unwrap()["id"], 2);
        assert_eq!(pick_person(&results, "John Smith", "Acting").unwrap()["id"], 1);
        assert_eq!(pick_person(&results, "Someone", "Acting").unwrap()["id"], 1);
    }

    #[test]
    fn keeps_directing_jobs_and_real_acting_roles() {
        let credits = json!({
            "crew": [
                { "id": 10, "job": "Director", "title": "A" },
                { "id": 11, "job": "Writer", "title": "B" },
                { "id": 10, "job": "Director", "title": "A" }
            ],
            "cast": [
                { "id": 20, "character": "Jack", "title": "C" },
                { "id": 21, "character": "Himself", "title": "D" },
                { "id": 22, "character": "Waiter (uncredited)", "title": "E" },
                { "id": 23, "character": "Selfridge", "title": "F" },
                { "id": 24, "character": "Jack", "title": "G", "video": true }
            ]
        });
        let ids = |v: Vec<Value>| v.iter().map(|p| p["id"].as_i64().unwrap()).collect::<Vec<_>>();
        assert_eq!(ids(person_movies(&credits, "director")), [10]);
        assert_eq!(ids(person_movies(&credits, "actor")), [20, 23]);
    }
}

// TVmaze (no key): air dates of series, used when there is no TMDb key.
const TVMAZE_BASE: &str = "https://api.tvmaze.com";

/// Shows matching a title: the `show` objects of TVmaze's search.
#[command]
pub async fn tvmaze_search(title: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let term = title.trim();
    if term.is_empty() { return Ok(err("Missing title")); }
    let client = get_http_client(&state);
    let url = format!("{TVMAZE_BASE}/search/shows?q={}", url_encode(term));
    let opts = ProxyJsonOptions { headers: vec![("User-Agent", OMNIO_UA)], http_error_prefix: "TVmaze", ..ProxyJsonOptions::default() };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => {
            let shows: Vec<Value> = v.as_array().cloned().unwrap_or_default().into_iter().filter_map(|r| r.get("show").cloned()).collect();
            Ok(ok(Value::Array(shows)))
        }
        Err(e) => Ok(err(e)),
    }
}

/// A show with its next episode embedded.
#[command]
pub async fn tvmaze_show(id: i64, state: State<'_, AppState>) -> Result<Value, ()> {
    let client = get_http_client(&state);
    let url = format!("{TVMAZE_BASE}/shows/{id}?embed=nextepisode");
    let opts = ProxyJsonOptions { headers: vec![("User-Agent", OMNIO_UA)], http_error_prefix: "TVmaze", ..ProxyJsonOptions::default() };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => Ok(ok(v)),
        Err(e) => Ok(err(e)),
    }
}

/// The best YouTube trailer TMDb lists: an official trailer in the
/// player's language first, then any trailer, then a teaser.
fn pick_trailer(videos: &[Value], lang: &str) -> Option<Value> {
    let score = |v: &Value| -> i32 {
        let kind = v["type"].as_str().unwrap_or_default();
        let mut s = match kind { "Trailer" => 0, "Teaser" => 20, _ => 100 };
        if v["official"].as_bool() != Some(true) { s += 5; }
        if v["iso_639_1"].as_str() != Some(lang) { s += 10; }
        s
    };
    videos
        .iter()
        .filter(|v| v["site"].as_str() == Some("YouTube") && v["key"].as_str().is_some_and(|k| !k.is_empty()))
        .filter(|v| score(v) < 100)
        .min_by_key(|v| score(v))
        .map(|v| json!({ "key": v["key"], "name": v["name"] }))
}

// TMDb trailer for a movie or show (YouTube key), found by id or by
// title and year. `{ ok, data: { key, name } | null }`.
#[command]
#[allow(non_snake_case)]
pub async fn tmdb_trailer(apiKey: String, kind: String, id: Option<i64>, title: String, year: Option<String>, language: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let key = apiKey.trim().to_string();
    let kind = if kind == "tv" { "tv" } else { "movie" };
    if key.is_empty() { return Ok(err("Missing API key")); }
    let client = get_http_client(&state);
    let id = match id.filter(|i| *i > 0) {
        Some(i) => i,
        None => {
            let term = title.trim();
            if term.is_empty() { return Ok(err("Missing title")); }
            let year_param = match year.as_deref().map(str::trim).filter(|y| y.len() == 4) {
                Some(y) if kind == "movie" => format!("&year={y}"),
                Some(y) => format!("&first_air_date_year={y}"),
                None => String::new(),
            };
            let url = format!("{TMDB_BASE}/search/{kind}?api_key={}&query={}&include_adult=false{year_param}", url_encode(&key), url_encode(term));
            match proxy_json(&client, &url, ProxyJsonOptions::default()).await {
                Ok(v) => match v.get("results").and_then(|r| r.as_array()).and_then(|r| r.first()).and_then(|r| r.get("id")).and_then(|i| i.as_i64()) {
                    Some(i) => i,
                    None => return Ok(ok(Value::Null)),
                },
                Err(e) => return Ok(err(e)),
            }
        }
    };
    let lang: String = language.chars().take(2).collect::<String>().to_lowercase();
    let lang = if lang.len() == 2 { lang } else { "en".to_string() };
    let url = format!("{TMDB_BASE}/{kind}/{id}/videos?api_key={}&include_video_language={lang},en,null", url_encode(&key));
    match proxy_json(&client, &url, ProxyJsonOptions::default()).await {
        Ok(v) => {
            let list = v.get("results").and_then(|r| r.as_array()).cloned().unwrap_or_default();
            Ok(ok(pick_trailer(&list, &lang).unwrap_or(Value::Null)))
        }
        Err(e) => Ok(err(e)),
    }
}

#[cfg(test)]
mod trailer_tests {
    use super::*;

    #[test]
    fn prefers_official_trailers_in_the_players_language() {
        let videos = vec![
            json!({ "site": "YouTube", "key": "teaser", "type": "Teaser", "official": true, "iso_639_1": "es" }),
            json!({ "site": "YouTube", "key": "en-trailer", "type": "Trailer", "official": true, "iso_639_1": "en" }),
            json!({ "site": "YouTube", "key": "es-trailer", "type": "Trailer", "official": true, "iso_639_1": "es" }),
            json!({ "site": "Vimeo", "key": "vimeo", "type": "Trailer", "official": true, "iso_639_1": "es" }),
            json!({ "site": "YouTube", "key": "clip", "type": "Clip", "official": true, "iso_639_1": "es" }),
        ];
        assert_eq!(pick_trailer(&videos, "es").unwrap()["key"], "es-trailer");
        assert_eq!(pick_trailer(&videos, "en").unwrap()["key"], "en-trailer");
        assert!(pick_trailer(&videos[3..], "es").is_none());
    }
}

// setlist.fm: the shows an artist played on a day (date as YYYY-MM-DD),
// each with its venue and songs. Needs the user's key.
#[command]
pub async fn setlistfm_search(apiKey: String, artist: String, date: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let key = apiKey.trim();
    let artist = artist.trim();
    if key.is_empty() || artist.is_empty() { return Ok(err("Missing API key or artist")); }
    let parts: Vec<&str> = date.trim().split('-').collect();
    let [y, m, d] = parts.as_slice() else { return Ok(err("Missing date")) };
    let url = format!(
        "https://api.setlist.fm/rest/1.0/search/setlists?artistName={}&date={d}-{m}-{y}&p=1",
        url_encode(artist)
    );
    let client = get_http_client(&state);
    let opts = ProxyJsonOptions {
        method: Method::GET,
        headers: vec![("Accept", "application/json"), ("x-api-key", key), ("User-Agent", OMNIO_UA)],
        body: None,
        http_error_prefix: "setlist.fm",
    };
    match proxy_json(&client, &url, opts).await {
        Ok(v) => Ok(ok(v.get("setlist").cloned().unwrap_or(json!([])))),
        // No show that day comes back as a 404.
        Err(e) if e.contains("404") => Ok(ok(json!([]))),
        Err(e) => Ok(err(e)),
    }
}
