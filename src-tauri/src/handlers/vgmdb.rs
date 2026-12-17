// VGMdb in a window of its own. vgmdb.net sits behind a check that only
// lets real browsers in, and it has no working API, so Omnio opens the
// site in a webview the user browses like any browser. On album pages
// `vgmdb_picker.js` adds a "Use this album in Omnio" button; pressing it
// sends the page's data to an address this window intercepts, and the
// album reaches the app as the `vgmdb:picked` event.
//
// The window is not in any capability, so the site has no access to
// Omnio's commands. Links that leave VGMdb open in the default browser.

use serde_json::{json, Value};
use tauri::{command, AppHandle, Emitter, Manager, Url, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_shell::ShellExt;

const LABEL: &str = "vgmdb";
const PICK_HOST: &str = "omnio-pick.invalid";
const PICKER_JS: &str = include_str!("vgmdb_picker.js");

/// Hosts the window may show: VGMdb, its image server and the browser check.
fn allowed(url: &Url) -> bool {
    match url.scheme() {
        "about" | "data" | "blob" => return true,
        "https" | "http" => {}
        _ => return false,
    }
    let host = url.host_str().unwrap_or("");
    host == "vgmdb.net"
        || host.ends_with(".vgmdb.net")
        || host.ends_with(".vgm.io")
        || host == "challenges.cloudflare.com"
}

/// The album the picker sent, from `https://omnio-pick.invalid/vgmdb?d=<json>`.
fn picked_album(url: &Url) -> Option<Value> {
    if url.host_str() != Some(PICK_HOST) {
        return None;
    }
    let data = url.query_pairs().find(|(k, _)| k == "d").map(|(_, v)| v.into_owned())?;
    serde_json::from_str::<Value>(&data).ok().filter(|v| v.is_object())
}

fn search_url(query: &str) -> Result<Url, String> {
    let q = query.trim();
    let raw = if q.is_empty() {
        "https://vgmdb.net/".to_string()
    } else {
        format!("https://vgmdb.net/search?q={}&type=album", urlencoding::encode(q))
    };
    Url::parse(&raw).map_err(|e| e.to_string())
}

/// Opens (or brings back) the VGMdb window, searching for `query`.
/// `button` is the picker button's text in the app's language.
#[command]
pub async fn vgmdb_open(app: AppHandle, query: String, button: String) -> Result<Value, ()> {
    let url = match search_url(&query) {
        Ok(u) => u,
        Err(e) => return Ok(json!({ "ok": false, "error": e })),
    };
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.navigate(url);
        let _ = window.unminimize();
        let _ = window.set_focus();
        return Ok(json!({ "ok": true, "data": null }));
    }
    // The label goes in as a JSON string literal, so any quote is escaped.
    let label = serde_json::to_string(&button).unwrap_or_else(|_| "\"Use this album in Omnio\"".into());
    let script = PICKER_JS.replace("'__OMNIO_LABEL__'", &label);
    let handle = app.clone();
    let built = WebviewWindowBuilder::new(&app, LABEL, WebviewUrl::External(url))
        .title("VGMdb · Omnio")
        .inner_size(1100.0, 820.0)
        .min_inner_size(640.0, 480.0)
        .initialization_script(&script)
        .on_navigation(move |target| {
            if let Some(album) = picked_album(target) {
                let _ = handle.emit("vgmdb:picked", album);
                let h = handle.clone();
                // Closing from inside the navigation callback can stall the webview.
                tauri::async_runtime::spawn(async move {
                    if let Some(w) = h.get_webview_window(LABEL) {
                        let _ = w.close();
                    }
                });
                return false;
            }
            if allowed(target) {
                return true;
            }
            // Same opener updates.rs uses for links to the browser.
            #[allow(deprecated)]
            let _ = handle.shell().open(target.to_string(), None);
            false
        })
        .build();
    Ok(match built {
        Ok(_) => json!({ "ok": true, "data": null }),
        Err(e) => json!({ "ok": false, "error": e.to_string() }),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_window_on_vgmdb() {
        let ok = |s: &str| allowed(&Url::parse(s).unwrap());
        assert!(ok("https://vgmdb.net/album/69486"));
        assert!(ok("https://media.vgm.io/albums/68/69486/x.jpg"));
        assert!(ok("https://challenges.cloudflare.com/cdn-cgi/x"));
        assert!(!ok("https://open.spotify.com/album/x"));
        assert!(!ok("https://vgmdb.net.example.com/"));
        assert!(!ok("file:///C:/Windows"));
    }

    #[test]
    fn reads_the_picked_album() {
        let data = urlencoding::encode(r#"{"id":"69486","titles":{"en":"Hollow Knight"}}"#);
        let url = Url::parse(&format!("https://omnio-pick.invalid/vgmdb?d={data}")).unwrap();
        assert_eq!(picked_album(&url).unwrap()["id"], "69486");
        assert!(picked_album(&Url::parse("https://vgmdb.net/album/1?d=%7B%7D").unwrap()).is_none());
        assert!(picked_album(&Url::parse("https://omnio-pick.invalid/vgmdb?d=nope").unwrap()).is_none());
    }

    #[test]
    fn searches_for_the_title() {
        assert_eq!(search_url("Hollow Knight").unwrap().as_str(), "https://vgmdb.net/search?q=Hollow%20Knight&type=album");
        assert_eq!(search_url("  ").unwrap().as_str(), "https://vgmdb.net/");
    }

    #[test]
    fn the_picker_has_its_button_label() {
        assert!(PICKER_JS.contains("'__OMNIO_LABEL__'"));
    }
}
