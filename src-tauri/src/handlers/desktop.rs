// Desktop-only conveniences: an icon in the system tray (closing the
// window then keeps Omnio running there) and a system-wide shortcut that
// brings Omnio up with Quick add open. Both are set from Settings >
// Behavior; the renderer sends the tray menu's labels in its language.

use serde::Deserialize;
use serde_json::{json, Value};
use tauri::AppHandle;

#[cfg(desktop)]
use std::sync::atomic::{AtomicBool, Ordering};
#[cfg(desktop)]
use tauri::{Emitter, Manager};

/// Closing the main window hides it instead while the tray icon is on.
#[cfg(desktop)]
pub static CLOSE_TO_TRAY: AtomicBool = AtomicBool::new(false);

#[cfg(desktop)]
const TRAY_ID: &str = "omnio-tray";

/// The renderer opens Quick add when it hears this.
#[cfg(desktop)]
const QUICK_ADD_EVENT: &str = "omnio-quick-add";

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrayLabels {
    open: String,
    quick_add: String,
    quit: String,
}

#[cfg(desktop)]
pub fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

#[cfg(desktop)]
fn open_quick_add(app: &AppHandle) {
    show_main(app);
    let _ = app.emit(QUICK_ADD_EVENT, ());
}

#[cfg(desktop)]
fn build_tray(app: &AppHandle, labels: &TrayLabels) -> tauri::Result<()> {
    use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
    use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

    let open = MenuItem::with_id(app, "open", &labels.open, true, None::<&str>)?;
    let quick = MenuItem::with_id(app, "quick-add", &labels.quick_add, true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, "quit", &labels.quit, true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quick, &sep, &quit])?;

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("Omnio")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show_main(app),
            "quick-add" => open_quick_add(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(())
}

/// Turns the tray icon on or off (rebuilding it picks up new labels).
#[tauri::command]
pub fn desktop_set_tray(app: AppHandle, enabled: bool, labels: TrayLabels) -> Value {
    #[cfg(desktop)]
    {
        let _ = app.remove_tray_by_id(TRAY_ID);
        CLOSE_TO_TRAY.store(false, Ordering::SeqCst);
        if enabled {
            if let Err(e) = build_tray(&app, &labels) {
                return json!({ "ok": false, "error": e.to_string() });
            }
            CLOSE_TO_TRAY.store(true, Ordering::SeqCst);
        }
        json!({ "ok": true })
    }
    #[cfg(mobile)]
    {
        let _ = (app, enabled, labels);
        json!({ "ok": false, "error": "Not available on this device" })
    }
}

/// Replaces the system-wide Quick add shortcut; an empty one turns it off.
/// Fails when the keys aren't valid or another app already uses them.
#[tauri::command]
pub fn desktop_set_quick_add_shortcut(app: AppHandle, accelerator: String) -> Value {
    #[cfg(desktop)]
    {
        use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
        let shortcuts = app.global_shortcut();
        let _ = shortcuts.unregister_all();
        let acc = accelerator.trim();
        if acc.is_empty() {
            return json!({ "ok": true });
        }
        match shortcuts.on_shortcut(acc, |app, _shortcut, event| {
            if event.state() == ShortcutState::Pressed {
                open_quick_add(app);
            }
        }) {
            Ok(()) => json!({ "ok": true }),
            Err(e) => json!({ "ok": false, "error": e.to_string() }),
        }
    }
    #[cfg(mobile)]
    {
        let _ = (app, accelerator);
        json!({ "ok": false, "error": "Not available on this device" })
    }
}
