// The player's personal bests on speedrun.com (public API, no key): every
// game, category and level they hold a time in. Only the username is sent.

use crate::net::get_http_client;
use crate::state::AppState;
use serde_json::{json, Value};
use tauri::{command, State};

const API: &str = "https://www.speedrun.com/api/v1";
const UA: &str = "Omnio ( https://github.com/TonyMontania/Omnio )";

async fn get(client: &reqwest::Client, url: &str) -> Result<Value, String> {
    let resp = client
        .get(url)
        .header("User-Agent", UA)
        .send()
        .await
        .map_err(|e| crate::net::describe_send_error(url, &e))?;
    if !resp.status().is_success() {
        return Err(format!("speedrun.com {}", resp.status()));
    }
    resp.json().await.map_err(|e| e.to_string())
}

/// `{ ok, data: { runs: [...] } }`, or `{ ok: false, error: "no-user" }`.
#[command]
pub async fn speedrun_pbs(user: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let user = user.trim();
    if user.is_empty() {
        return Ok(json!({ "ok": false, "error": "missing-account" }));
    }
    let client = get_http_client(&state);
    let found = match get(&client, &format!("{API}/users?lookup={}", urlencoding::encode(user))).await {
        Ok(v) => v,
        Err(e) => return Ok(json!({ "ok": false, "error": e })),
    };
    let Some(id) = found["data"].as_array().and_then(|l| l.first()).and_then(|u| u["id"].as_str()).map(String::from) else {
        return Ok(json!({ "ok": false, "error": "no-user" }));
    };
    let pbs = match get(&client, &format!("{API}/users/{id}/personal-bests?embed=game,category,level")).await {
        Ok(v) => v,
        Err(e) => return Ok(json!({ "ok": false, "error": e })),
    };
    let runs: Vec<Value> = pbs["data"].as_array().cloned().unwrap_or_default().iter().map(|pb| {
        let run = &pb["run"];
        let category = pb["category"]["data"]["name"].as_str().unwrap_or_default();
        let level = pb["level"]["data"]["name"].as_str();
        json!({
            "id": run["id"],
            "gameId": pb["game"]["data"]["id"],
            "game": pb["game"]["data"]["names"]["international"],
            "category": match level { Some(l) => format!("{l} · {category}"), None => category.to_string() },
            "seconds": run["times"]["primary_t"],
            "place": pb["place"],
            "date": run["date"],
            "url": run["weblink"],
        })
    }).collect();
    Ok(json!({ "ok": true, "data": { "runs": runs } }))
}
