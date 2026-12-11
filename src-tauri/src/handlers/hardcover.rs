// Hardcover's GraphQL API with the user's personal token. The queries
// themselves live in src/utils/hardcover.ts; this only adds the token,
// keeps it out of the webview's network and turns GraphQL errors into
// readable ones.

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use reqwest::Method;
use serde_json::{json, Value};
use tauri::{command, State};

const ENDPOINT: &str = "https://api.hardcover.app/v1/graphql";
const UA: &str = "Omnio book tracker (https://github.com/TonyMontania/Omnio)";

/// The token as Hardcover shows it may already start with "Bearer ".
fn bearer(token: &str) -> String {
    let t = token.trim();
    let t = t.strip_prefix("Bearer ").or_else(|| t.strip_prefix("bearer ")).unwrap_or(t).trim();
    format!("Bearer {t}")
}

#[command]
pub async fn hardcover_query(token: String, query: String, variables: Option<Value>, state: State<'_, AppState>) -> Result<Value, String> {
    if token.trim().is_empty() {
        return Err("Add your Hardcover token in Settings → Integrations".into());
    }
    let auth = bearer(&token);
    let body = json!({ "query": query, "variables": variables.unwrap_or(json!({})) }).to_string();
    let opts = ProxyJsonOptions {
        method: Method::POST,
        headers: vec![("Content-Type", "application/json"), ("authorization", auth.as_str()), ("User-Agent", UA)],
        body: Some(body),
        http_error_prefix: "Hardcover",
    };
    let v = proxy_json(&get_http_client(&state), ENDPOINT, opts).await?;
    if let Some(msg) = v.pointer("/errors/0/message").and_then(Value::as_str) {
        return Err(format!("Hardcover: {msg}"));
    }
    if let Some(msg) = v.get("error").and_then(Value::as_str) {
        return Err(format!("Hardcover: {msg}"));
    }
    Ok(v.get("data").cloned().unwrap_or(Value::Null))
}

#[cfg(test)]
mod tests {
    #[test]
    fn tokens_get_one_bearer_prefix() {
        assert_eq!(super::bearer("abc"), "Bearer abc");
        assert_eq!(super::bearer(" Bearer abc "), "Bearer abc");
    }
}
