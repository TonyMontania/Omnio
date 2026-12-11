// ListenBrainz: a user's most-listened releases from their public
// statistics. No token is needed to read them.

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use reqwest::Method;
use serde_json::Value;
use tauri::{command, State};

const UA: &str = "Omnio/0.5.0 ( https://github.com/TonyMontania/Omnio )";
const RANGES: &[&str] = &["week", "month", "quarter", "half_yearly", "year", "all_time"];

fn user_ok(user: &str) -> bool {
    !user.is_empty() && user.chars().all(|c| c.is_alphanumeric() || "-_.".contains(c))
}

#[command]
pub async fn listenbrainz_top_releases(user: String, range: String, count: u32, state: State<'_, AppState>) -> Result<Value, String> {
    let user = user.trim();
    if !user_ok(user) {
        return Err("Write your ListenBrainz username".into());
    }
    let range = if RANGES.contains(&range.as_str()) { range } else { "all_time".into() };
    let url = format!("https://api.listenbrainz.org/1/stats/user/{user}/releases?range={range}&count={}", count.clamp(1, 1000));
    let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("Accept", "application/json"), ("User-Agent", UA)], body: None, http_error_prefix: "ListenBrainz" };
    let v = proxy_json(&get_http_client(&state), &url, opts).await?;
    // Statistics not computed yet come back empty.
    Ok(v.pointer("/payload/releases").cloned().unwrap_or(Value::Array(vec![])))
}

#[cfg(test)]
mod tests {
    #[test]
    fn usernames_stay_in_the_path() {
        assert!(super::user_ok("rob_1.x"));
        assert!(!super::user_ok("a/b"));
        assert!(!super::user_ok(""));
    }
}
