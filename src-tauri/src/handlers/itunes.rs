// iTunes Search: albums with their artwork, which Apple serves at any
// size up to 3000 px. No key needed.

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use reqwest::Method;
use serde_json::Value;
use tauri::{command, State};

fn encode(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (b as char).to_string(),
            b' ' => "+".into(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

#[command]
pub async fn itunes_albums(term: String, country: Option<String>, state: State<'_, AppState>) -> Result<Value, String> {
    let term = term.trim();
    if term.is_empty() {
        return Ok(Value::Array(vec![]));
    }
    let cc = country.filter(|c| c.len() == 2 && c.chars().all(|x| x.is_ascii_alphabetic())).unwrap_or_else(|| "US".into());
    let url = format!("https://itunes.apple.com/search?entity=album&limit=50&country={cc}&term={}", encode(term));
    let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("Accept", "application/json")], body: None, http_error_prefix: "iTunes" };
    let v = proxy_json(&get_http_client(&state), &url, opts).await?;
    Ok(v.get("results").cloned().unwrap_or(Value::Array(vec![])))
}

#[cfg(test)]
mod tests {
    #[test]
    fn search_terms_are_escaped() {
        assert_eq!(super::encode("AC/DC back in black"), "AC%2FDC+back+in+black");
    }
}
