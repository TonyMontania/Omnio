// Upcoming concerts of an artist from Ticketmaster's Discovery API (free
// key). The answer goes back as is; src/utils/concerts.ts keeps the
// shows where the artist plays.

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use reqwest::Method;
use serde_json::Value;
use tauri::{command, State};

fn encode(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (b as char).to_string(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

#[command]
pub async fn concerts_upcoming(key: String, artist: String, country: Option<String>, state: State<'_, AppState>) -> Result<Value, String> {
    if key.trim().is_empty() {
        return Err("Add your Ticketmaster key in Settings → Integrations".into());
    }
    let mut url = format!(
        "https://app.ticketmaster.com/discovery/v2/events.json?classificationName=music&sort=date,asc&size=50&keyword={}&apikey={}",
        encode(artist.trim()),
        encode(key.trim())
    );
    if let Some(c) = country.filter(|c| c.len() == 2 && c.chars().all(|x| x.is_ascii_alphabetic())) {
        url.push_str(&format!("&countryCode={}", c.to_ascii_uppercase()));
    }
    let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("Accept", "application/json")], body: None, http_error_prefix: "Ticketmaster" };
    proxy_json(&get_http_client(&state), &url, opts).await
}

#[cfg(test)]
mod tests {
    #[test]
    fn artist_names_are_escaped() {
        assert_eq!(super::encode("AC/DC & Co"), "AC%2FDC%20%26%20Co");
    }
}
