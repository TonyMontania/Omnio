// Desktop-only conveniences: an icon in the system tray (closing the
// window then keeps Omnio running there), a system-wide shortcut that
// brings Omnio up with Quick add open, and starting with Windows. All are
// set from Settings > Behavior; the renderer sends the tray menu's labels
// in its language.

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

/// Windows started Omnio with "start minimized": the window waits in the
/// taskbar, or in the tray once the renderer turns the tray icon on.
#[cfg(desktop)]
pub static LAUNCHED_MINIMIZED: AtomicBool = AtomicBool::new(false);

/// The argument the startup entry adds for "start minimized".
pub const MINIMIZED_ARG: &str = "--minimized";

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
            if LAUNCHED_MINIMIZED.swap(false, Ordering::SeqCst) {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.hide();
                }
            }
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

// ---- Start with Windows ----------------------------------------------
// An entry under HKCU\...\Run, so it needs no admin rights and only
// applies to this Windows user. The entry is the source of truth (the
// settings file doesn't store it), so Task Manager changes show up too.

#[cfg(windows)]
mod autostart {
    use super::MINIMIZED_ARG;
    use std::io::{ErrorKind, Result};
    use winreg::enums::{HKEY_CURRENT_USER, KEY_SET_VALUE};
    use winreg::RegKey;

    const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
    // Where Task Manager > Startup apps records turning an entry off.
    const APPROVED: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run";
    const NAME: &str = "Omnio";

    fn command(minimized: bool) -> Result<String> {
        let exe = std::env::current_exe()?.to_string_lossy().into_owned();
        Ok(if minimized { format!("\"{exe}\" {MINIMIZED_ARG}") } else { format!("\"{exe}\"") })
    }

    fn ignore_missing(r: Result<()>) -> Result<()> {
        match r {
            Err(e) if e.kind() == ErrorKind::NotFound => Ok(()),
            other => other,
        }
    }

    pub fn read() -> Option<String> {
        RegKey::predef(HKEY_CURRENT_USER).open_subkey(RUN).ok()?.get_value::<String, _>(NAME).ok()
    }

    /// Turned off in Task Manager (first byte 3 means disabled there).
    pub fn blocked() -> bool {
        RegKey::predef(HKEY_CURRENT_USER)
            .open_subkey(APPROVED)
            .and_then(|k| k.get_raw_value(NAME))
            .map(|v| v.bytes.first() == Some(&3))
            .unwrap_or(false)
    }

    pub fn enable(minimized: bool) -> Result<()> {
        let (key, _) = RegKey::predef(HKEY_CURRENT_USER).create_subkey(RUN)?;
        key.set_value(NAME, &command(minimized)?)?;
        // Turning it on here also undoes an earlier "off" from Task Manager.
        ignore_missing(
            RegKey::predef(HKEY_CURRENT_USER)
                .open_subkey_with_flags(APPROVED, KEY_SET_VALUE)
                .and_then(|k| k.delete_value(NAME)),
        )
    }

    pub fn disable() -> Result<()> {
        ignore_missing(
            RegKey::predef(HKEY_CURRENT_USER)
                .open_subkey_with_flags(RUN, KEY_SET_VALUE)
                .and_then(|k| k.delete_value(NAME)),
        )
    }

    /// A portable copy that was moved: point the entry at where Omnio runs
    /// from now. Dev builds leave it alone so they never take it over.
    pub fn follow_moved_exe() {
        if cfg!(debug_assertions) {
            return;
        }
        let Some(current) = read() else { return };
        let minimized = current.contains(MINIMIZED_ARG);
        if command(minimized).map(|c| c != current).unwrap_or(false) {
            let _ = enable(minimized);
        }
    }
}

/// Called once at startup: remembers a minimized start and keeps the
/// startup entry pointing at this copy of Omnio.
#[cfg(desktop)]
pub fn on_launch(app: &AppHandle) {
    if std::env::args().any(|a| a == MINIMIZED_ARG) {
        LAUNCHED_MINIMIZED.store(true, Ordering::SeqCst);
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.minimize();
        }
    }
    #[cfg(windows)]
    autostart::follow_moved_exe();
}

/// Whether Omnio starts with Windows, and minimized or not.
#[tauri::command]
pub fn desktop_autostart_get() -> Value {
    #[cfg(windows)]
    {
        match autostart::read() {
            Some(cmd) => json!({ "available": true, "enabled": true, "minimized": cmd.contains(MINIMIZED_ARG), "blocked": autostart::blocked() }),
            None => json!({ "available": true, "enabled": false, "minimized": false, "blocked": false }),
        }
    }
    #[cfg(not(windows))]
    {
        json!({ "available": false, "enabled": false, "minimized": false, "blocked": false })
    }
}

#[tauri::command]
pub fn desktop_autostart_set(enabled: bool, minimized: bool) -> Value {
    #[cfg(windows)]
    {
        let r = if enabled { autostart::enable(minimized) } else { autostart::disable() };
        match r {
            Ok(()) => json!({ "ok": true }),
            Err(e) => json!({ "ok": false, "error": e.to_string() }),
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (enabled, minimized);
        json!({ "ok": false, "error": "Only on Windows" })
    }
}

/// Scales the whole interface (text, icons and spacing), like browser zoom.
#[tauri::command]
pub fn desktop_set_zoom(app: AppHandle, scale: f64) -> Value {
    #[cfg(desktop)]
    {
        let scale = scale.clamp(0.75, 1.5);
        match app.get_webview_window("main") {
            Some(w) => match w.set_zoom(scale) {
                Ok(()) => json!({ "ok": true }),
                Err(e) => json!({ "ok": false, "error": e.to_string() }),
            },
            None => json!({ "ok": false, "error": "no main window" }),
        }
    }
    #[cfg(not(desktop))]
    {
        let _ = (app, scale);
        json!({ "ok": false, "error": "desktop only" })
    }
}
