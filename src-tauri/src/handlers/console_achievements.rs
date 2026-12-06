// The player's own trophies and achievements on consoles, with unlock
// dates, in the same shape as the Steam and RetroAchievements imports
// (src/utils/achievementSync.ts).
//
// PlayStation has no public API: this uses the one the PlayStation app
// uses, signed in with the NPSSO token the player copies from their
// playstation.com session. It's unofficial and may stop working. Xbox goes
// through OpenXBL (xbl.io), with the player's free OpenXBL key.

use crate::net::{describe_send_error, get_http_client};
use crate::state::AppState;
use reqwest::{Client, StatusCode};
use serde_json::{json, Value};
use std::collections::HashMap;
use tauri::{command, State};

fn ok(data: Value) -> Value {
    json!({ "ok": true, "data": data })
}

fn err(msg: impl Into<String>) -> Value {
    json!({ "ok": false, "error": msg.into() })
}

// -- PlayStation -------------------------------------------------------

const PSN_AUTH: &str = "https://ca.account.sony.com/api/authz/v3/oauth";
const PSN_TROPHY: &str = "https://m.np.playstation.com/api/trophy/v1";
// The PlayStation app's public client id / secret and redirect, as used by
// every PSN trophy tool.
const PSN_CLIENT_ID: &str = "09515159-7237-4370-9b40-3806e67c0891";
const PSN_BASIC: &str = "Basic MDk1MTUxNTktNzIzNy00MzcwLTliNDAtMzgwNmU2N2MwODkxOnVjUGprYTV0bnRCMktxc1A=";
const PSN_REDIRECT: &str = "com.scee.psxandroid.scecompcall://redirect";

/// NPSSO token → access token. Two steps: an authorization code read from
/// a redirect (so this client must not follow redirects), then the token.
async fn psn_token(npsso: &str) -> Result<String, String> {
    let npsso = npsso.trim();
    if npsso.is_empty() {
        return Err("missing-account".into());
    }
    let client = Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|e| e.to_string())?;
    let url = format!(
        "{PSN_AUTH}/authorize?access_type=offline&client_id={PSN_CLIENT_ID}&redirect_uri={}&response_type=code&scope={}",
        urlencoding::encode(PSN_REDIRECT),
        urlencoding::encode("psn:mobile.v2.core psn:clientapp"),
    );
    let resp = client
        .get(&url)
        .header("Cookie", format!("npsso={npsso}"))
        .send()
        .await
        .map_err(|e| describe_send_error(&url, &e))?;
    let location = resp.headers().get("location").and_then(|v| v.to_str().ok()).unwrap_or_default().to_string();
    let code = location
        .split(['?', '&'])
        .find_map(|p| p.strip_prefix("code="))
        .map(String::from)
        .ok_or_else(|| "invalid-key".to_string())?;
    let body = format!(
        "code={}&redirect_uri={}&grant_type=authorization_code&token_format=jwt",
        urlencoding::encode(&code),
        urlencoding::encode(PSN_REDIRECT)
    );
    let token_url = format!("{PSN_AUTH}/token");
    let resp = client
        .post(&token_url)
        .header("Content-Type", "application/x-www-form-urlencoded")
        .header("Authorization", PSN_BASIC)
        .body(body)
        .send()
        .await
        .map_err(|e| describe_send_error(&token_url, &e))?;
    if !resp.status().is_success() {
        return Err("invalid-key".into());
    }
    let v: Value = resp.json().await.map_err(|e| e.to_string())?;
    v["access_token"].as_str().map(String::from).ok_or_else(|| "invalid-key".into())
}

async fn psn_get(client: &Client, token: &str, url: &str, language: &str) -> Result<Value, String> {
    let resp = client
        .get(url)
        .bearer_auth(token)
        .header("Accept-Language", language)
        .send()
        .await
        .map_err(|e| describe_send_error(url, &e))?;
    match resp.status() {
        StatusCode::UNAUTHORIZED | StatusCode::FORBIDDEN => Err("invalid-key".into()),
        s if !s.is_success() => Err(format!("PlayStation {s}")),
        _ => resp.json().await.map_err(|e| e.to_string()),
    }
}

/// Every game with trophies on the player's account.
#[command]
pub async fn psn_titles(npsso: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let token = match psn_token(&npsso).await {
        Ok(t) => t,
        Err(e) => return Ok(err(e)),
    };
    let client = get_http_client(&state);
    let mut titles = Vec::new();
    let mut offset = 0;
    loop {
        let url = format!("{PSN_TROPHY}/users/me/trophyTitles?limit=800&offset={offset}");
        let page = match psn_get(&client, &token, &url, "en-US").await {
            Ok(v) => v,
            Err(e) => return Ok(err(e)),
        };
        let list = page["trophyTitles"].as_array().cloned().unwrap_or_default();
        let count = list.len();
        for t in list {
            let earned = &t["earnedTrophies"];
            let defined = &t["definedTrophies"];
            let sum = |v: &Value| ["bronze", "silver", "gold", "platinum"].iter().map(|k| v[k].as_i64().unwrap_or(0)).sum::<i64>();
            titles.push(json!({
                "id": t["npCommunicationId"],
                "name": t["trophyTitleName"],
                "platform": t["trophyTitlePlatform"],
                "service": t["npServiceName"],
                "earned": sum(earned),
                "total": sum(defined),
            }));
        }
        offset += count;
        let total = page["totalItemCount"].as_u64().unwrap_or(0) as usize;
        if count == 0 || offset >= total {
            break;
        }
    }
    Ok(ok(json!({ "titles": titles })))
}

/// A game's trophies with the player's unlock dates.
#[command]
pub async fn psn_trophies(npsso: String, id: String, service: Option<String>, language: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let token = match psn_token(&npsso).await {
        Ok(t) => t,
        Err(e) => return Ok(err(e)),
    };
    let client = get_http_client(&state);
    let id_enc = urlencoding::encode(id.trim()).into_owned();
    let service = service.unwrap_or_default();
    let svc = if service.is_empty() { String::new() } else { format!("?npServiceName={}", urlencoding::encode(&service)) };
    let base = format!("{PSN_TROPHY}/npCommunicationIds/{id_enc}/trophyGroups");
    let (defs, mine, groups) = (
        psn_get(&client, &token, &format!("{base}/all/trophies{svc}"), &language).await,
        psn_get(&client, &token, &format!("{PSN_TROPHY}/users/me/npCommunicationIds/{id_enc}/trophyGroups/all/trophies{svc}"), &language).await,
        psn_get(&client, &token, &format!("{base}{svc}"), &language).await,
    );
    let defs = match defs {
        Ok(v) => v,
        Err(e) => return Ok(err(e)),
    };
    let mine = mine.unwrap_or(Value::Null);
    let earned: HashMap<i64, &Value> = mine["trophies"].as_array().map(|l| l.iter().filter_map(|t| Some((t["trophyId"].as_i64()?, t))).collect()).unwrap_or_default();
    let group_names: HashMap<String, String> = groups
        .ok()
        .and_then(|g| g["trophyGroups"].as_array().cloned())
        .map(|l| l.iter().filter_map(|g| Some((g["trophyGroupId"].as_str()?.to_string(), g["trophyGroupName"].as_str()?.to_string()))).collect())
        .unwrap_or_default();
    let list: Vec<Value> = defs["trophies"].as_array().cloned().unwrap_or_default().iter().map(|t| {
        let tid = t["trophyId"].as_i64().unwrap_or(0);
        let me = earned.get(&tid);
        let unlocked = me.filter(|m| m["earned"].as_bool() == Some(true)).and_then(|m| m["earnedDateTime"].as_str());
        let group = t["trophyGroupId"].as_str().filter(|g| *g != "default").and_then(|g| group_names.get(g));
        json!({
            // The service ("trophy" before PS5, "trophy2" on PS5) is kept so a later sync asks the same way.
            "apiName": format!("psn:{}@{service}:{tid}", id.trim()),
            "name": t["trophyName"],
            "description": t["trophyDetail"],
            "icon": t["trophyIconUrl"],
            "hidden": t["trophyHidden"].as_bool().unwrap_or(false),
            "percent": me.and_then(|m| m["trophyEarnedRate"].as_str()).and_then(|s| s.parse::<f64>().ok()),
            "grade": t["trophyType"],
            "group": group,
            "unlockedAt": unlocked,
        })
    }).collect();
    if list.is_empty() {
        return Ok(err("This game has no trophies."));
    }
    Ok(ok(json!({ "achievements": list })))
}

// -- Xbox (OpenXBL) ----------------------------------------------------

const XBL: &str = "https://xbl.io/api/v2";

async fn xbl_get(client: &Client, key: &str, url: &str, language: &str) -> Result<Value, String> {
    if key.trim().is_empty() {
        return Err("missing-account".into());
    }
    let resp = client
        .get(url)
        .header("X-Authorization", key.trim())
        .header("Accept", "application/json")
        .header("Accept-Language", language)
        .send()
        .await
        .map_err(|e| describe_send_error(url, &e))?;
    match resp.status() {
        StatusCode::UNAUTHORIZED | StatusCode::FORBIDDEN => Err("invalid-key".into()),
        s if !s.is_success() => Err(format!("OpenXBL {s}")),
        _ => resp.json().await.map_err(|e| e.to_string()),
    }
}

/// Every game with achievements on the player's Xbox account.
#[command]
pub async fn xbox_titles(key: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let client = get_http_client(&state);
    let v = match xbl_get(&client, &key, &format!("{XBL}/achievements"), "en-US").await {
        Ok(v) => v,
        Err(e) => return Ok(err(e)),
    };
    let titles: Vec<Value> = v["titles"].as_array().cloned().unwrap_or_default().iter().map(|t| json!({
        "id": t["titleId"].as_str().map(String::from).or_else(|| t["titleId"].as_i64().map(|n| n.to_string())),
        "name": t["name"],
        "platform": t["devices"].as_array().map(|d| d.iter().filter_map(Value::as_str).collect::<Vec<_>>().join(", ")),
        "earned": t["achievement"]["currentAchievements"],
        "total": t["achievement"]["totalAchievements"],
    })).collect();
    Ok(ok(json!({ "titles": titles })))
}

/// A game's achievements with the player's unlock dates.
#[command]
pub async fn xbox_achievements(key: String, id: String, language: String, state: State<'_, AppState>) -> Result<Value, ()> {
    let client = get_http_client(&state);
    let url = format!("{XBL}/achievements/title/{}", urlencoding::encode(id.trim()));
    let v = match xbl_get(&client, &key, &url, &language).await {
        Ok(v) => v,
        Err(e) => return Ok(err(e)),
    };
    let list: Vec<Value> = v["achievements"].as_array().cloned().unwrap_or_default().iter().map(|a| {
        let achieved = a["progressState"].as_str() == Some("Achieved");
        let when = a["progression"]["timeUnlocked"].as_str().filter(|s| !s.starts_with("0001"));
        let icon = a["mediaAssets"].as_array().and_then(|m| m.first()).and_then(|m| m["url"].as_str());
        json!({
            "apiName": format!("xbox:{}:{}", id.trim(), a["id"].as_str().unwrap_or_default()),
            "name": a["name"],
            "description": if achieved { &a["description"] } else { a.get("lockedDescription").filter(|d| d.as_str().is_some_and(|s| !s.is_empty())).unwrap_or(&a["description"]) },
            "icon": icon,
            "hidden": a["isSecret"].as_bool().unwrap_or(false),
            "percent": a["rarity"]["currentPercentage"].as_f64(),
            "unlockedAt": if achieved { json!(when) } else { Value::Null },
        })
    }).collect();
    if list.is_empty() {
        return Ok(err("This game has no achievements on Xbox."));
    }
    Ok(ok(json!({ "achievements": list })))
}
