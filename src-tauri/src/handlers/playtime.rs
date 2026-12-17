use serde::Deserialize;
#[cfg(desktop)]
use serde::Serialize;
use std::sync::{LazyLock, Mutex};
use tauri::AppHandle;

#[derive(Deserialize, Clone)]
pub struct WatchEntry {
    id: String,
    exe: String,
}

#[cfg(desktop)]
#[derive(Serialize, Clone)]
struct Running {
    id: String,
    running: bool,
}

#[cfg(desktop)]
#[derive(Serialize, Clone)]
struct Session {
    id: String,
    seconds: u64,
}

static WATCHED: LazyLock<Mutex<Vec<WatchEntry>>> = LazyLock::new(|| Mutex::new(Vec::new()));

fn normalize(path: &str) -> String {
    path.trim().replace('\\', "/").to_lowercase()
}

#[tauri::command]
pub fn playtime_watch(app: AppHandle, entries: Vec<WatchEntry>) {
    let entries: Vec<WatchEntry> = entries.into_iter()
        .filter(|e| !e.exe.trim().is_empty())
        .map(|e| WatchEntry { id: e.id, exe: normalize(&e.exe) })
        .collect();
    *WATCHED.lock().expect("playtime list") = entries;
    #[cfg(desktop)]
    watcher::start(app);
    #[cfg(mobile)]
    let _ = app;
}

#[cfg(desktop)]
mod watcher {
    use super::{normalize, Running, Session, WATCHED};
    use std::collections::{HashMap, HashSet};
    use std::sync::Once;
    use std::time::{Duration, Instant};
    use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};
    use tauri::{AppHandle, Emitter};

    const POLL: Duration = Duration::from_secs(10);
    const CHUNK: Duration = Duration::from_secs(5 * 60);

    static START: Once = Once::new();

    pub fn start(app: AppHandle) {
        START.call_once(|| {
            std::thread::spawn(move || run(app));
        });
    }

    fn running_exes(sys: &mut System) -> (HashSet<String>, HashSet<String>) {
        sys.refresh_processes_specifics(ProcessesToUpdate::All, true, ProcessRefreshKind::nothing().with_exe(UpdateKind::OnlyIfNotSet));
        let mut paths = HashSet::new();
        let mut names = HashSet::new();
        for p in sys.processes().values() {
            if let Some(exe) = p.exe() {
                paths.insert(normalize(&exe.to_string_lossy()));
            }
            names.insert(p.name().to_string_lossy().to_lowercase());
        }
        (paths, names)
    }

    fn run(app: AppHandle) {
        let mut sys = System::new();
        let mut active: HashMap<String, (Instant, Instant)> = HashMap::new();
        loop {
            let watched = WATCHED.lock().map(|w| w.clone()).unwrap_or_default();
            let (paths, names) = running_exes(&mut sys);
            let now = Instant::now();
            for entry in &watched {
                let file = entry.exe.rsplit('/').next().unwrap_or(&entry.exe).to_string();
                let is_running = paths.contains(&entry.exe) || (!file.is_empty() && names.contains(&file));
                match (is_running, active.get(&entry.id).copied()) {
                    (true, None) => {
                        active.insert(entry.id.clone(), (now, now));
                        let _ = app.emit("playtime:running", Running { id: entry.id.clone(), running: true });
                    }
                    (true, Some((since, last))) if now.duration_since(last) >= super::watcher::CHUNK => {
                        let _ = app.emit("playtime:session", Session { id: entry.id.clone(), seconds: now.duration_since(last).as_secs() });
                        active.insert(entry.id.clone(), (since, now));
                    }
                    (false, Some((_, last))) => {
                        active.remove(&entry.id);
                        let _ = app.emit("playtime:session", Session { id: entry.id.clone(), seconds: now.duration_since(last).as_secs() });
                        let _ = app.emit("playtime:running", Running { id: entry.id.clone(), running: false });
                    }
                    _ => {}
                }
            }
            active.retain(|id, _| watched.iter().any(|e| &e.id == id));
            std::thread::sleep(POLL);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::normalize;

    #[test]
    fn paths_compare_regardless_of_case_and_slashes() {
        assert_eq!(normalize(r"C:\Games\Hades\Hades.exe"), normalize("c:/games/hades/HADES.EXE"));
    }
}
