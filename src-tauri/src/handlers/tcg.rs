// Card databases for the Trading Cards library: Scryfall (Magic), the
// Pokémon TCG API and YGOPRODeck (Yu-Gi-Oh!). None needs a key; the
// Pokémon one takes an optional key for higher limits.

use crate::net::get_http_client;
use crate::state::AppState;
use reqwest::{StatusCode, Url};
use serde_json::Value;
use tauri::{command, State};

fn search_url(game: &str, query: &str) -> Result<Url, String> {
    let q = query.trim();
    let parsed = match game {
        "magic" => Url::parse_with_params("https://api.scryfall.com/cards/search", &[("q", q), ("unique", "prints"), ("order", "released")]),
        "pokemon" => {
            let name = q.replace('"', "");
            Url::parse_with_params("https://api.pokemontcg.io/v2/cards", &[("q", format!("name:\"{name}*\"").as_str()), ("pageSize", "40"), ("orderBy", "-set.releaseDate")])
        }
        "yugioh" => Url::parse_with_params("https://db.ygoprodeck.com/api/v7/cardinfo.php", &[("fname", q)]),
        _ => return Err(format!("Unknown card game: {game}")),
    };
    parsed.map_err(|e| e.to_string())
}

fn card_url(game: &str, id: &str) -> Result<Url, String> {
    if id.is_empty() || !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-') {
        return Err("Invalid card id".into());
    }
    let parsed = match game {
        "magic" => Url::parse(&format!("https://api.scryfall.com/cards/{id}")),
        "pokemon" => Url::parse(&format!("https://api.pokemontcg.io/v2/cards/{id}")),
        "yugioh" => Url::parse_with_params("https://db.ygoprodeck.com/api/v7/cardinfo.php", &[("id", id)]),
        _ => return Err(format!("Unknown card game: {game}")),
    };
    parsed.map_err(|e| e.to_string())
}

/// GETs a card database. "Nothing found" (404 / 400) comes back as null.
async fn get(state: &State<'_, AppState>, game: &str, url: Url, api_key: Option<String>) -> Result<Value, String> {
    let mut req = get_http_client(state).get(url).header("Accept", "application/json");
    if game == "pokemon" {
        if let Some(key) = api_key.filter(|k| !k.trim().is_empty()) {
            req = req.header("X-Api-Key", key.trim().to_string());
        }
    }
    let res = req.send().await.map_err(|e| format!("Card database: {e}"))?;
    let status = res.status();
    if status == StatusCode::NOT_FOUND || status == StatusCode::BAD_REQUEST {
        return Ok(Value::Null);
    }
    if !status.is_success() {
        return Err(format!("Card database answered with error {}", status.as_u16()));
    }
    res.json::<Value>().await.map_err(|e| format!("Card database: {e}"))
}

#[command]
pub async fn tcg_search(game: String, query: String, api_key: Option<String>, state: State<'_, AppState>) -> Result<Value, String> {
    let url = search_url(&game, &query)?;
    get(&state, &game, url, api_key).await
}

#[command]
pub async fn tcg_card(game: String, id: String, api_key: Option<String>, state: State<'_, AppState>) -> Result<Value, String> {
    let url = card_url(&game, &id)?;
    get(&state, &game, url, api_key).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_search_urls() {
        assert!(search_url("magic", "Lightning Bolt").unwrap().as_str().contains("q=Lightning+Bolt"));
        assert!(search_url("pokemon", "Pika\"chu").unwrap().as_str().contains("name%3A%22Pikachu*%22"));
        assert!(search_url("yugioh", "dark magician").unwrap().as_str().contains("fname=dark+magician"));
        assert!(search_url("chess", "x").is_err());
    }

    #[test]
    fn rejects_odd_card_ids() {
        assert!(card_url("magic", "../users").is_err());
        assert!(card_url("pokemon", "").is_err());
        assert_eq!(card_url("pokemon", "base1-4").unwrap().as_str(), "https://api.pokemontcg.io/v2/cards/base1-4");
        assert!(card_url("yugioh", "46986414").unwrap().as_str().ends_with("id=46986414"));
    }
}
