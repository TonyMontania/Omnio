// Touhou world records: the verified score records per game, difficulty
// and shot type that maribelhearn.com publishes. No key needed.

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use reqwest::Method;
use serde_json::Value;
use tauri::{command, State};

const URL: &str = "https://maribelhearn.com/api/v1/replay/?ordering=game,difficulty,shot&type=Score&region=Eastern&verified=true&historical=true&score__wr=true";

#[command]
pub async fn touhou_world_records(state: State<'_, AppState>) -> Result<Value, String> {
    let opts = ProxyJsonOptions { method: Method::GET, headers: vec![("Accept", "application/json")], body: None, http_error_prefix: "World records" };
    let v = proxy_json(&get_http_client(&state), URL, opts).await?;
    match v {
        Value::Array(_) => Ok(v),
        _ => Err("The world record list came back in a shape Omnio doesn't know.".into()),
    }
}
