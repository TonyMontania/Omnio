// Game prices from CheapShark (no key needed): the best current deal for
// each title the Home "Deals" widget asks about. Only titles are sent.

use crate::net::get_http_client;
use crate::state::AppState;
use serde_json::{json, Value};
use tauri::{command, State};

const CHEAPSHARK: &str = "https://www.cheapshark.com/api/1.0/deals";
const UA: &str = "Omnio/0.5.0 ( https://github.com/TonyMontania/Omnio )";
/// Kept small: the widget shows a handful and CheapShark asks for restraint.
const MAX_TITLES: usize = 12;

/// The cheapest deal per title, or null where there is none. Same order as `titles`.
#[command]
pub async fn deals_lookup(titles: Vec<String>, state: State<'_, AppState>) -> Result<Value, ()> {
    let client = get_http_client(&state);
    let mut out = Vec::new();
    for title in titles.iter().take(MAX_TITLES) {
        let url = format!(
            "{CHEAPSHARK}?title={}&exact=1&sortBy=Price&pageSize=1",
            urlencoding::encode(title.trim())
        );
        let opts = crate::net::ProxyJsonOptions {
            method: reqwest::Method::GET,
            headers: vec![("User-Agent", UA), ("Accept", "application/json")],
            body: None,
            http_error_prefix: "CheapShark",
        };
        let deal = match crate::net::proxy_json(&client, &url, opts).await {
            Ok(Value::Array(list)) => list.into_iter().next().map(|d| json!({
                "title": d.get("title"),
                "salePrice": d.get("salePrice"),
                "normalPrice": d.get("normalPrice"),
                "savings": d.get("savings"),
                "dealID": d.get("dealID"),
            })),
            Ok(_) => None,
            // A rate limit or an outage: stop asking and return what we have.
            Err(_) => break,
        };
        out.push(deal.unwrap_or(Value::Null));
    }
    Ok(Value::Array(out))
}
