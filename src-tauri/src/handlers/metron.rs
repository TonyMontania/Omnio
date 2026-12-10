// Metron (metron.cloud), the free comic database: series, issues with
// their store dates, and story arcs in reading order. It asks for the
// user's own account (HTTP Basic). Every read goes through one command
// that only reaches Metron's API; the app shapes the answers
// (src/utils/metron.ts).

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use base64::Engine;
use reqwest::Method;
use serde_json::{json, Value};
use tauri::{command, State};

const API: &str = "https://metron.cloud/api/";
const UA: &str = "Omnio/0.5.0 ( https://github.com/TonyMontania/Omnio )";

/// A path under the API the app may ask for: series, issues, arcs and
/// publishers, with a plain query string.
fn allowed(path: &str) -> bool {
    let kinds = ["series/", "issue/", "arc/", "publisher/"];
    kinds.iter().any(|k| path.starts_with(k))
        && path.chars().all(|c| c.is_ascii_alphanumeric() || "/?&=-_.%+:".contains(c))
        && !path.contains("..")
}

/// One page, or every page of a list (up to `pages`) when it has `next`.
#[command]
pub async fn metron_get(
    user: String,
    password: String,
    path: String,
    pages: Option<u32>,
    state: State<'_, AppState>,
) -> Result<Value, String> {
    if user.trim().is_empty() || password.is_empty() {
        return Err("Add your Metron username and password in Settings → Integrations".into());
    }
    if !allowed(&path) {
        return Err("Not a Metron address".into());
    }
    let auth = format!("Basic {}", base64::engine::general_purpose::STANDARD.encode(format!("{}:{}", user.trim(), password)));
    let client = get_http_client(&state);
    let get = |url: String| {
        let opts = ProxyJsonOptions {
            method: Method::GET,
            headers: vec![("Accept", "application/json"), ("User-Agent", UA), ("Authorization", auth.as_str())],
            body: None,
            http_error_prefix: "Metron",
        };
        let client = client.clone();
        async move { proxy_json(&client, &url, opts).await }
    };
    let first = get(format!("{API}{path}")).await?;
    let max = pages.unwrap_or(1).clamp(1, 20);
    if max == 1 || first.get("results").is_none() {
        return Ok(first);
    }
    let mut results = first["results"].as_array().cloned().unwrap_or_default();
    let mut next = first["next"].as_str().map(String::from);
    let mut n = 1;
    while let Some(url) = next.take() {
        if n >= max || !url.starts_with(API) {
            break;
        }
        let page = get(url).await?;
        results.extend(page["results"].as_array().cloned().unwrap_or_default());
        next = page["next"].as_str().map(String::from);
        n += 1;
    }
    Ok(json!({ "count": first["count"], "results": results }))
}

#[cfg(test)]
mod tests {
    use super::allowed;

    #[test]
    fn only_reaches_metron_lists_and_records() {
        assert!(allowed("series/?name=saga"));
        assert!(allowed("issue/?series_id=12&store_date_range_after=2026-12-01"));
        assert!(allowed("arc/55/issue_list/"));
        assert!(!allowed("user/1/"));
        assert!(!allowed("series/../user/"));
        assert!(!allowed("series/?name=<x>"));
    }
}
