// Anime openings and endings from AnimeThemes (no key needed). Looked up
// when the detail page's tab is opened: by AniList id when the item has
// one, otherwise by title. Nothing is stored; the videos stream from
// their CDN.

use crate::net::get_http_client;
use crate::state::AppState;
use serde_json::Value;
use tauri::{command, State};

const API: &str = "https://api.animethemes.moe/anime";
const UA: &str = "Omnio/0.5.0 ( https://github.com/TonyMontania/Omnio )";
const INCLUDE: &str = "animethemes.animethemeentries.videos,animethemes.song.artists";

/// The AnimeThemes `anime` list for the match (at most one entry).
#[command]
pub async fn animethemes_lookup(anilist_id: Option<i64>, title: String, state: State<'_, AppState>) -> Result<Value, String> {
    let client = get_http_client(&state);
    let url = match anilist_id.filter(|id| *id > 0) {
        Some(id) => format!(
            "{API}?filter[has]=resources&filter[site]=AniList&filter[external_id]={id}&include={INCLUDE}&page[size]=1"
        ),
        None => format!(
            "{API}?q={}&include={INCLUDE}&page[size]=1",
            urlencoding::encode(title.trim())
        ),
    };
    let opts = crate::net::ProxyJsonOptions {
        method: reqwest::Method::GET,
        headers: vec![("User-Agent", UA), ("Accept", "application/json")],
        body: None,
        http_error_prefix: "AnimeThemes",
    };
    crate::net::proxy_json(&client, &url, opts).await
}
