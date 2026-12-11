// What a Discogs collection is worth: Discogs' own estimate for the whole
// collection (owner only, with the user's token) and the lowest price a
// release is for sale at. Both need the user's Personal Access Token.

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use reqwest::Method;
use serde_json::Value;
use tauri::{command, State};

const UA: &str = "Omnio/0.5.0 +https://github.com/TonyMontania/Omnio";
const CURRENCIES: &[&str] = &["USD", "GBP", "EUR", "CAD", "AUD", "JPY", "CHF", "MXN", "BRL", "NZD", "SEK", "ZAR"];

fn user_ok(user: &str) -> bool {
    !user.is_empty() && user.chars().all(|c| c.is_alphanumeric() || "-_.".contains(c))
}

async fn get(state: &State<'_, AppState>, token: &str, url: &str) -> Result<Value, String> {
    if token.trim().is_empty() {
        return Err("Add your Discogs token in Settings → Integrations".into());
    }
    let auth = format!("Discogs token={}", token.trim());
    let opts = ProxyJsonOptions {
        method: Method::GET,
        headers: vec![("Accept", "application/json"), ("User-Agent", UA), ("Authorization", auth.as_str())],
        body: None,
        http_error_prefix: "Discogs",
    };
    proxy_json(&get_http_client(state), url, opts).await
}

/// Discogs' estimate for the whole collection: minimum, median and maximum.
#[command]
pub async fn discogs_collection_value(username: String, token: String, state: State<'_, AppState>) -> Result<Value, String> {
    let user = username.trim();
    if !user_ok(user) {
        return Err("Write your Discogs username".into());
    }
    get(&state, &token, &format!("https://api.discogs.com/users/{user}/collection/value")).await
}

/// How many copies of a release are for sale and the lowest price.
#[command]
pub async fn discogs_release_stats(id: u64, token: String, currency: Option<String>, state: State<'_, AppState>) -> Result<Value, String> {
    let cur = currency.map(|c| c.to_ascii_uppercase()).filter(|c| CURRENCIES.contains(&c.as_str())).unwrap_or_else(|| "USD".into());
    get(&state, &token, &format!("https://api.discogs.com/marketplace/stats/{id}?curr_abbr={cur}")).await
}

#[cfg(test)]
mod tests {
    #[test]
    fn usernames_stay_in_the_path() {
        assert!(super::user_ok("vinyl_fan-1"));
        assert!(!super::user_ok("a/../b"));
    }
}
