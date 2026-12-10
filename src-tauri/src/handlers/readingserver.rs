// The series on the user's own comic and manga server: Komga or Kavita.
// Each is reached at the address the user gives, usually on their own
// network, with an API key. This only reads; nothing changes on the
// server. The raw answers go back to the app, which turns them into
// library items (src/utils/readingServer.ts).

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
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

fn encode(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (b as char).to_string(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

async fn komga(client: &reqwest::Client, base: &str, key: &str) -> Result<Value, String> {
    let headers = vec![("Accept", "application/json"), ("X-API-Key", key)];
    let get = |url: String| {
        let opts = ProxyJsonOptions { method: Method::GET, headers: headers.clone(), body: None, http_error_prefix: "Komga" };
        async move { proxy_json(client, &url, opts).await }
    };
    let libraries = get(format!("{base}/api/v1/libraries")).await?;
    let mut series = Vec::new();
    for page in 0..200 {
        let answer = get(format!("{base}/api/v1/series?page={page}&size=500")).await?;
        series.extend(answer["content"].as_array().cloned().unwrap_or_default());
        if answer["last"].as_bool().unwrap_or(true) {
            break;
        }
    }
    Ok(json!({ "libraries": libraries, "series": series }))
}

async fn kavita(client: &reqwest::Client, base: &str, key: &str) -> Result<Value, String> {
    let login = ProxyJsonOptions {
        method: Method::POST,
        headers: vec![("Accept", "application/json"), ("Content-Type", "application/json")],
        body: Some("{}".into()),
        http_error_prefix: "Kavita",
    };
    let auth = proxy_json(client, &format!("{base}/api/Plugin/authenticate?apiKey={}&pluginName=Omnio", encode(key)), login).await?;
    let token = auth["token"].as_str().ok_or("Kavita didn't accept the API key")?;
    let bearer = format!("Bearer {token}");
    let headers = vec![("Accept", "application/json"), ("Content-Type", "application/json"), ("Authorization", bearer.as_str())];
    let opts = |method: Method, body: Option<String>| ProxyJsonOptions { method, headers: headers.clone(), body, http_error_prefix: "Kavita" };
    let libraries = proxy_json(client, &format!("{base}/api/Library/libraries"), opts(Method::GET, None)).await?;
    let filter = json!({ "statements": [], "combination": 1, "limitTo": 0, "sortOptions": { "sortField": 1, "isAscending": true } }).to_string();
    let mut series = Vec::new();
    for page in 1..200 {
        let url = format!("{base}/api/Series/all-v2?PageNumber={page}&PageSize=500");
        let answer = proxy_json(client, &url, opts(Method::POST, Some(filter.clone()))).await?;
        let list = answer.as_array().cloned().unwrap_or_default();
        let n = list.len();
        series.extend(list);
        if n < 500 {
            break;
        }
    }
    Ok(json!({ "libraries": libraries, "series": series }))
}

/// Every series the server has, in its own shape, with its libraries.
#[command]
pub async fn readingserver_library(kind: String, url: String, key: String, state: State<'_, AppState>) -> Result<Value, String> {
    let client = get_http_client(&state);
    let base = base_url(&url)?;
    match kind.as_str() {
        "komga" => komga(&client, &base, key.trim()).await,
        "kavita" => kavita(&client, &base, key.trim()).await,
        _ => Err(format!("Unknown reading server: {kind}")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keys_are_escaped_in_the_address() {
        assert_eq!(encode("a b/c+d"), "a%20b%2Fc%2Bd");
        assert!(base_url("192.168.1.2:25600").is_err());
        assert_eq!(base_url("http://nas:5000/").unwrap(), "http://nas:5000");
    }
}
