// How well a Steam game runs on Linux and the Steam Deck: the ProtonDB
// community tier and Valve's Deck Verified category. Only the Steam app id
// is sent. ProtonDB has no official API; its public summary file is used.

use crate::net::get_http_client;
use crate::state::AppState;
use serde_json::{json, Value};
use tauri::{command, State};

const UA: &str = "Omnio ( https://github.com/TonyMontania/Omnio )";

async fn get_json(client: &reqwest::Client, url: &str) -> Option<Value> {
    let resp = client.get(url).header("User-Agent", UA).send().await.ok()?;
    if !resp.status().is_success() {
        return None;
    }
    resp.json().await.ok()
}

/// Valve's numeric Deck category as the app's value.
fn deck_category(n: i64) -> &'static str {
    match n {
        3 => "verified",
        2 => "playable",
        1 => "unsupported",
        _ => "unknown",
    }
}

/// `{ proton, deck }`, each null when the service has nothing for the game.
#[command]
pub async fn compat_lookup(appid: u32, state: State<'_, AppState>) -> Result<Value, String> {
    let client = get_http_client(&state);
    let proton_url = format!("https://www.protondb.com/api/v1/reports/summaries/{appid}.json");
    let deck_url = format!("https://store.steampowered.com/saleaction/ajaxgetdeckappcompatibilityreport?nAppID={appid}");
    let (proton, deck) = tokio::join!(get_json(&client, &proton_url), get_json(&client, &deck_url));
    let tier = proton
        .as_ref()
        .and_then(|p| p["tier"].as_str())
        .filter(|t| matches!(*t, "platinum" | "gold" | "silver" | "bronze" | "borked"));
    let deck = deck
        .as_ref()
        .filter(|d| d["success"].as_i64() == Some(1))
        .and_then(|d| d["results"]["resolved_category"].as_i64())
        .map(deck_category);
    Ok(json!({ "proton": tier, "deck": deck }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deck_categories_map_to_app_values() {
        assert_eq!(deck_category(3), "verified");
        assert_eq!(deck_category(2), "playable");
        assert_eq!(deck_category(1), "unsupported");
        assert_eq!(deck_category(0), "unknown");
    }
}
