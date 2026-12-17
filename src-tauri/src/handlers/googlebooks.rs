// Google Books: search and volume details, with more Spanish editions
// than other sources. A free API key is optional, but Google's shared
// anonymous quota runs out often, so its absence is reported clearly.

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use reqwest::Method;
use serde_json::Value;
use tauri::{command, State};

const BASE: &str = "https://www.googleapis.com/books/v1/volumes";

fn encode(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (b as char).to_string(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

fn with_key(url: String, key: &Option<String>) -> String {
    match key.as_deref().map(str::trim).filter(|k| !k.is_empty()) {
        Some(k) => format!("{url}&key={}", encode(k)),
        None => url,
    }
}

async fn get(state: &State<'_, AppState>, url: &str, key: &Option<String>) -> Result<Value, String> {
    let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("Accept", "application/json")], body: None, http_error_prefix: "Google Books" };
    proxy_json(&get_http_client(state), url, opts).await.map_err(|e| {
        if key.as_deref().map(str::trim).unwrap_or("").is_empty() && e.contains("429") {
            "Google Books' shared quota is used up. Add your own free key in Settings → Integrations.".to_string()
        } else {
            e
        }
    })
}

#[command]
pub async fn googlebooks_search(query: String, key: Option<String>, lang: Option<String>, state: State<'_, AppState>) -> Result<Value, String> {
    let mut url = format!("{BASE}?maxResults=40&printType=books&q={}", encode(query.trim()));
    if let Some(l) = lang.filter(|l| l.len() == 2 && l.chars().all(|c| c.is_ascii_alphabetic())) {
        url.push_str(&format!("&langRestrict={l}"));
    }
    let v = get(&state, &with_key(url, &key), &key).await?;
    Ok(v.get("items").cloned().unwrap_or(Value::Array(vec![])))
}

#[command]
pub async fn googlebooks_volume(id: String, key: Option<String>, state: State<'_, AppState>) -> Result<Value, String> {
    if id.is_empty() || !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
        return Err("Invalid Google Books id".into());
    }
    get(&state, &with_key(format!("{BASE}/{id}?projection=full"), &key), &key).await
}

#[cfg(test)]
mod tests {
    #[test]
    fn keys_are_added_only_when_set() {
        assert_eq!(super::with_key("u?a=1".into(), &None), "u?a=1");
        assert_eq!(super::with_key("u?a=1".into(), &Some(" k ".into())), "u?a=1&key=k");
        assert_eq!(super::encode("García Márquez"), "Garc%C3%ADa%20M%C3%A1rquez");
    }
}
