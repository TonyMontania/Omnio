// BoardGameGeek XML API: search, game details and a user's collection and
// plays. BoardGameGeek asks every app for a token of its own; each user
// registers one (free, non-commercial) and pastes it in Settings.

use crate::net::get_http_client;
use crate::state::AppState;
use serde_json::{json, Value};
use tauri::{command, State};

const BASE: &str = "https://boardgamegeek.com/xmlapi2/";
const PATHS: &[&str] = &["search", "thing", "collection", "plays"];

/// GETs one XML API endpoint. Answers `{ status, body }` so the caller can
/// tell a queued collection (202) from an answer.
#[command]
pub async fn bgg_get(path: String, params: Vec<(String, String)>, token: String, state: State<'_, AppState>) -> Result<Value, String> {
    if !PATHS.contains(&path.as_str()) {
        return Err(format!("Unknown BoardGameGeek endpoint: {path}"));
    }
    let token = token.trim();
    if token.is_empty() {
        return Err("Add your BoardGameGeek token in Settings → Integrations first.".into());
    }
    let res = get_http_client(&state)
        .get(format!("{BASE}{path}"))
        .query(&params)
        .bearer_auth(token)
        .send()
        .await
        .map_err(|e| format!("BoardGameGeek: {e}"))?;
    let status = res.status().as_u16();
    let body = res.text().await.map_err(|e| format!("BoardGameGeek: {e}"))?;
    Ok(json!({ "status": status, "body": body }))
}
