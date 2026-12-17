use reqwest::Client;
use serde_json::Value;
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::AtomicBool;
use std::sync::{Mutex, RwLock};

#[allow(dead_code)]
pub struct SearchCacheEntry {
    pub result: Value,
    pub expires_ms: u64,
}

#[allow(dead_code)]
pub struct AppState {
    pub http_client: RwLock<Client>,

    pub search_cache: Mutex<HashMap<String, SearchCacheEntry>>,

    pub search_cache_loaded: AtomicBool,

    pub last_hashes: Mutex<HashMap<PathBuf, String>>,
}

impl Default for AppState {
    fn default() -> Self {
        let http_client = Client::builder()
            .build()
            .expect("reqwest::Client default build failed");
        Self {
            http_client: RwLock::new(http_client),
            search_cache: Mutex::new(HashMap::new()),
            search_cache_loaded: AtomicBool::new(false),
            last_hashes: Mutex::new(HashMap::new()),
        }
    }
}
