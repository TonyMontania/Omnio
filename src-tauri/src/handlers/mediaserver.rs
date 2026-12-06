// Watched movies and shows from the user's own media server: Plex,
// Jellyfin (or Emby) and Kodi. Each server is reached at the address the
// user gives, usually on their own network. This only reads; nothing is
// changed on the server. The raw answers go back to the app, which turns
// them into rows (src/utils/mediaServer.ts).

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use base64::Engine;
use reqwest::Method;
use serde_json::{json, Value};
use tauri::{command, State};

fn base_url(url: &str) -> Result<String, String> {
    let trimmed = url.trim().trim_end_matches('/');
    let lower = trimmed.to_ascii_lowercase();
    if !(lower.starts_with("http://") || lower.starts_with("https://")) {
        return Err("The address has to start with http:// or https://".into());
    }
    Ok(trimmed.to_string())
}

async fn plex(client: &reqwest::Client, base: &str, token: &str) -> Result<Value, String> {
    let headers = vec![("Accept", "application/json"), ("X-Plex-Token", token)];
    let get = |url: String| {
        let opts = ProxyJsonOptions { method: Method::GET, headers: headers.clone(), body: None, http_error_prefix: "Plex" };
        async move { proxy_json(client, &url, opts).await }
    };
    let sections = get(format!("{base}/library/sections")).await?;
    let mut out = Vec::new();
    let dirs = sections["MediaContainer"]["Directory"].as_array().cloned().unwrap_or_default();
    for dir in dirs {
        let kind = dir["type"].as_str().unwrap_or("");
        if kind != "movie" && kind != "show" {
            continue;
        }
        let Some(key) = dir["key"].as_str() else { continue };
        let items = get(format!("{base}/library/sections/{key}/all?includeGuids=1")).await?;
        out.push(json!({ "type": kind, "items": items["MediaContainer"]["Metadata"] }));
    }
    Ok(json!({ "sections": out }))
}

async fn jellyfin(client: &reqwest::Client, base: &str, token: &str, user: &str) -> Result<Value, String> {
    let headers = vec![("Accept", "application/json"), ("X-Emby-Token", token)];
    let get = |url: String| {
        let opts = ProxyJsonOptions { method: Method::GET, headers: headers.clone(), body: None, http_error_prefix: "Jellyfin" };
        async move { proxy_json(client, &url, opts).await }
    };
    let users = get(format!("{base}/Users")).await?;
    let list = users.as_array().cloned().unwrap_or_default();
    let wanted = user.trim().to_lowercase();
    let chosen = if wanted.is_empty() {
        if list.len() == 1 { list.first().cloned() } else { None }
    } else {
        list.iter().find(|u| u["Name"].as_str().map(|n| n.to_lowercase()) == Some(wanted.clone())).cloned()
    };
    let Some(chosen) = chosen else {
        let names: Vec<&str> = list.iter().filter_map(|u| u["Name"].as_str()).collect();
        return Err(format!("users:{}", names.join(", ")));
    };
    let id = chosen["Id"].as_str().unwrap_or_default();
    let items = get(format!(
        "{base}/Users/{id}/Items?IncludeItemTypes=Movie,Series&Recursive=true&Fields=ProviderIds,ProductionYear&EnableUserData=true"
    ))
    .await?;
    let episodes = get(format!(
        "{base}/Users/{id}/Items?IncludeItemTypes=Episode&Recursive=true&IsPlayed=true&EnableUserData=true&Fields=SeriesId"
    ))
    .await?;
    Ok(json!({ "items": items["Items"], "episodes": episodes["Items"] }))
}

async fn kodi(client: &reqwest::Client, base: &str, user: &str, password: &str) -> Result<Value, String> {
    let auth = if user.is_empty() && password.is_empty() {
        String::new()
    } else {
        format!("Basic {}", base64::engine::general_purpose::STANDARD.encode(format!("{user}:{password}")))
    };
    let call = |method: &str, properties: &[&str]| {
        let body = json!({ "jsonrpc": "2.0", "id": 1, "method": method, "params": { "properties": properties } }).to_string();
        let mut headers = vec![("Content-Type", "application/json"), ("Accept", "application/json")];
        if !auth.is_empty() {
            headers.push(("Authorization", auth.as_str()));
        }
        let opts = ProxyJsonOptions { method: Method::POST, headers, body: Some(body), http_error_prefix: "Kodi" };
        let url = format!("{base}/jsonrpc");
        async move { proxy_json(client, &url, opts).await }
    };
    let movies = call("VideoLibrary.GetMovies", &["title", "year", "playcount", "lastplayed", "userrating", "uniqueid"]).await?;
    let shows = call(
        "VideoLibrary.GetTVShows",
        &["title", "year", "episode", "watchedepisodes", "lastplayed", "userrating", "uniqueid"],
    )
    .await?;
    if let Some(err) = movies.get("error").or_else(|| shows.get("error")) {
        return Err(format!("Kodi: {}", err["message"].as_str().unwrap_or("error")));
    }
    Ok(json!({ "movies": movies["result"]["movies"], "tvshows": shows["result"]["tvshows"] }))
}

/// Everything the server knows about movies and shows, in its own shape.
#[command]
pub async fn mediaserver_library(
    kind: String,
    url: String,
    token: Option<String>,
    user: Option<String>,
    password: Option<String>,
    state: State<'_, AppState>,
) -> Result<Value, String> {
    let client = get_http_client(&state);
    let base = base_url(&url)?;
    let token = token.unwrap_or_default();
    let user = user.unwrap_or_default();
    match kind.as_str() {
        "plex" => plex(&client, &base, token.trim()).await,
        "jellyfin" => jellyfin(&client, &base, token.trim(), &user).await,
        "kodi" => kodi(&client, &base, user.trim(), &password.unwrap_or_default()).await,
        _ => Err(format!("Unknown media server: {kind}")),
    }
}
