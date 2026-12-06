// Game prices for the wishlist and the Home "Deals" widget. With an
// IsThereAnyDeal key the prices come from there, in the currency of the
// chosen country and across more stores; without one, from CheapShark (no
// key, US dollars). Only titles and Steam app ids are sent.

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use reqwest::{Client, Method};
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashMap;
use tauri::{command, State};

const CHEAPSHARK: &str = "https://www.cheapshark.com/api/1.0";
const ITAD: &str = "https://api.isthereanydeal.com";
const UA: &str = "Omnio ( https://github.com/TonyMontania/Omnio )";
/// Kept small: both services ask for restraint.
const MAX_GAMES: usize = 40;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DealQuery {
    title: String,
    steam_app_id: Option<String>,
}

fn opts(method: Method, body: Option<String>, prefix: &'static str) -> ProxyJsonOptions<'static> {
    ProxyJsonOptions {
        method,
        headers: vec![("User-Agent", UA), ("Accept", "application/json"), ("Content-Type", "application/json")],
        body,
        http_error_prefix: prefix,
    }
}

fn num(v: &Value) -> Option<f64> {
    v.as_f64().or_else(|| v.as_str().and_then(|s| s.parse().ok()))
}

async fn cheapshark(client: &Client, games: &[DealQuery]) -> Result<Vec<Value>, String> {
    // 1. Each game's CheapShark id, by Steam app id when there is one.
    let mut ids: Vec<Option<String>> = Vec::new();
    for g in games {
        let url = match g.steam_app_id.as_deref().filter(|s| !s.is_empty()) {
            Some(app) => format!("{CHEAPSHARK}/games?steamAppID={}", urlencoding::encode(app)),
            None => format!("{CHEAPSHARK}/games?title={}&exact=1&limit=1", urlencoding::encode(g.title.trim())),
        };
        let found = match proxy_json(client, &url, opts(Method::GET, None, "CheapShark")).await {
            Ok(Value::Array(list)) => list.first().and_then(|h| h["gameID"].as_str().map(String::from)),
            Ok(_) => None,
            // A rate limit or an outage: stop asking.
            Err(e) if ids.is_empty() => return Err(e),
            Err(_) => break,
        };
        ids.push(found);
    }
    // 2. Store names, for "at Steam".
    let stores: HashMap<String, String> = match proxy_json(client, &format!("{CHEAPSHARK}/stores"), opts(Method::GET, None, "CheapShark")).await {
        Ok(Value::Array(list)) => list
            .iter()
            .filter_map(|s| Some((s["storeID"].as_str()?.to_string(), s["storeName"].as_str()?.to_string())))
            .collect(),
        _ => HashMap::new(),
    };
    // 3. Prices, 25 games per request.
    let known: Vec<&String> = ids.iter().flatten().collect();
    let mut details: HashMap<String, Value> = HashMap::new();
    for chunk in known.chunks(25) {
        let list = chunk.iter().map(|s| s.as_str()).collect::<Vec<_>>().join(",");
        if let Ok(Value::Object(map)) = proxy_json(client, &format!("{CHEAPSHARK}/games?ids={list}"), opts(Method::GET, None, "CheapShark")).await {
            details.extend(map);
        }
    }
    Ok(games
        .iter()
        .enumerate()
        .map(|(i, _)| {
            let Some(Some(id)) = ids.get(i) else { return Value::Null };
            let Some(d) = details.get(id) else { return Value::Null };
            let best = d["deals"].as_array().and_then(|deals| {
                deals.iter().min_by(|a, b| {
                    num(&a["price"]).unwrap_or(f64::MAX).total_cmp(&num(&b["price"]).unwrap_or(f64::MAX))
                })
            });
            let Some(best) = best else { return Value::Null };
            let price = num(&best["price"]);
            let regular = num(&best["retailPrice"]);
            json!({
                "price": price,
                "regular": regular,
                "cut": num(&best["savings"]).map(|s| s.round()),
                "lowest": num(&d["cheapestPriceEver"]["price"]),
                "shop": best["storeID"].as_str().and_then(|s| stores.get(s)),
                "url": best["dealID"].as_str().map(|id| format!("https://www.cheapshark.com/redirect?dealID={id}")),
                "currency": "USD",
            })
        })
        .collect())
}

async fn itad(client: &Client, games: &[DealQuery], key: &str, country: &str) -> Result<Vec<Value>, String> {
    let key = urlencoding::encode(key.trim()).into_owned();
    let mut ids: Vec<Option<String>> = Vec::new();
    for g in games {
        let by = match g.steam_app_id.as_deref().filter(|s| !s.is_empty()) {
            Some(app) => format!("appid={}", urlencoding::encode(app)),
            None => format!("title={}", urlencoding::encode(g.title.trim())),
        };
        let url = format!("{ITAD}/games/lookup/v1?key={key}&{by}");
        let found = match proxy_json(client, &url, opts(Method::GET, None, "IsThereAnyDeal")).await {
            Ok(v) if v["found"].as_bool() == Some(true) => v["game"]["id"].as_str().map(String::from),
            Ok(_) => None,
            Err(e) if ids.is_empty() => return Err(e),
            Err(_) => break,
        };
        ids.push(found);
    }
    let known: Vec<String> = ids.iter().flatten().cloned().collect();
    let mut prices: HashMap<String, Value> = HashMap::new();
    if !known.is_empty() {
        let url = format!("{ITAD}/games/prices/v3?key={key}&country={}", urlencoding::encode(country));
        let body = serde_json::to_string(&known).unwrap_or_default();
        if let Value::Array(list) = proxy_json(client, &url, opts(Method::POST, Some(body), "IsThereAnyDeal")).await? {
            for p in list {
                if let Some(id) = p["id"].as_str() {
                    prices.insert(id.to_string(), p.clone());
                }
            }
        }
    }
    Ok(games
        .iter()
        .enumerate()
        .map(|(i, _)| {
            let Some(Some(id)) = ids.get(i) else { return Value::Null };
            let Some(p) = prices.get(id) else { return Value::Null };
            let best = p["deals"].as_array().and_then(|deals| {
                deals.iter().min_by(|a, b| {
                    num(&a["price"]["amount"]).unwrap_or(f64::MAX).total_cmp(&num(&b["price"]["amount"]).unwrap_or(f64::MAX))
                })
            });
            let Some(best) = best else { return Value::Null };
            json!({
                "price": num(&best["price"]["amount"]),
                "regular": num(&best["regular"]["amount"]),
                "cut": num(&best["cut"]),
                "lowest": num(&p["historyLow"]["all"]["amount"]),
                "shop": best["shop"]["name"],
                "url": best["url"],
                "currency": best["price"]["currency"],
            })
        })
        .collect())
}

/// The best current price per game, or null where there is none. Same order as `games`.
#[command]
pub async fn deals_prices(
    games: Vec<DealQuery>,
    itad_key: Option<String>,
    country: Option<String>,
    state: State<'_, AppState>,
) -> Result<Value, String> {
    let client = get_http_client(&state);
    let games: Vec<DealQuery> = games.into_iter().take(MAX_GAMES).collect();
    let key = itad_key.unwrap_or_default();
    let list = if key.trim().is_empty() {
        cheapshark(&client, &games).await?
    } else {
        let country = country.filter(|c| c.len() == 2).unwrap_or_else(|| "US".into()).to_uppercase();
        itad(&client, &games, &key, &country).await?
    };
    Ok(Value::Array(list))
}
