use serde_json::{json, Value};
use std::io::{Read, Write};
use std::sync::Mutex;
use tauri::command;

#[cfg(windows)]
type Conn = std::fs::File;
#[cfg(unix)]
type Conn = std::os::unix::net::UnixStream;

struct Session {
    client_id: String,
    conn: Conn,
}

static SESSION: Mutex<Option<Session>> = Mutex::new(None);

fn write_frame(conn: &mut Conn, op: u32, body: &Value) -> std::io::Result<()> {
    let data = serde_json::to_vec(body).unwrap_or_default();
    let mut frame = Vec::with_capacity(8 + data.len());
    frame.extend_from_slice(&op.to_le_bytes());
    frame.extend_from_slice(&(data.len() as u32).to_le_bytes());
    frame.extend_from_slice(&data);
    conn.write_all(&frame)?;
    conn.flush()
}

fn read_frame(conn: &mut Conn) -> std::io::Result<(u32, Value)> {
    let mut head = [0u8; 8];
    conn.read_exact(&mut head)?;
    let op = u32::from_le_bytes([head[0], head[1], head[2], head[3]]);
    let len = u32::from_le_bytes([head[4], head[5], head[6], head[7]]) as usize;
    if len > 1 << 20 {
        return Err(std::io::Error::new(std::io::ErrorKind::InvalidData, "frame too large"));
    }
    let mut body = vec![0u8; len];
    conn.read_exact(&mut body)?;
    Ok((op, serde_json::from_slice(&body).unwrap_or(Value::Null)))
}

#[cfg(windows)]
fn open_pipe(i: u8) -> std::io::Result<Conn> {
    std::fs::OpenOptions::new().read(true).write(true).open(format!(r"\\.\pipe\discord-ipc-{i}"))
}

#[cfg(unix)]
fn open_pipe(i: u8) -> std::io::Result<Conn> {
    let mut last = std::io::Error::new(std::io::ErrorKind::NotFound, "Discord isn't running");
    let dirs = ["XDG_RUNTIME_DIR", "TMPDIR", "TMP", "TEMP"].iter().filter_map(|k| std::env::var(k).ok()).chain(std::iter::once("/tmp".to_string()));
    for dir in dirs {
        for sub in ["", "app/com.discordapp.Discord/", "snap.discord/"] {
            match std::os::unix::net::UnixStream::connect(format!("{dir}/{sub}discord-ipc-{i}")) {
                Ok(s) => {
                    let _ = s.set_read_timeout(Some(std::time::Duration::from_secs(3)));
                    return Ok(s);
                }
                Err(e) => last = e,
            }
        }
    }
    Err(last)
}

fn connect(client_id: &str) -> Result<Session, String> {
    let mut last = String::from("Discord isn't running");
    for i in 0..10 {
        let Ok(mut conn) = open_pipe(i) else { continue };
        if let Err(e) = write_frame(&mut conn, 0, &json!({ "v": 1, "client_id": client_id })) {
            last = e.to_string();
            continue;
        }
        match read_frame(&mut conn) {
            Ok((1, v)) if v.get("evt").and_then(|e| e.as_str()) == Some("READY") => {
                return Ok(Session { client_id: client_id.to_string(), conn });
            }
            Ok((_, v)) => last = v.get("message").and_then(|m| m.as_str()).unwrap_or("Discord refused the connection").to_string(),
            Err(e) => last = e.to_string(),
        }
    }
    Err(last)
}

static NONCE: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(1);

fn send_activity(session: &mut Session, activity: &Value) -> Result<(), String> {
    let nonce = NONCE.fetch_add(1, std::sync::atomic::Ordering::Relaxed).to_string();
    let args = if activity.is_null() {
        json!({ "pid": std::process::id() })
    } else {
        json!({ "pid": std::process::id(), "activity": activity })
    };
    write_frame(&mut session.conn, 1, &json!({ "cmd": "SET_ACTIVITY", "args": args, "nonce": nonce }))
        .map_err(|e| e.to_string())?;
    let (_, answer) = read_frame(&mut session.conn).map_err(|e| e.to_string())?;
    if answer.get("evt").and_then(|e| e.as_str()) == Some("ERROR") {
        let msg = answer.pointer("/data/message").and_then(|m| m.as_str()).unwrap_or("Discord rejected the activity");
        return Err(msg.to_string());
    }
    Ok(())
}

fn set_blocking(client_id: String, activity: Value) -> Result<(), String> {
    let mut guard = SESSION.lock().map_err(|_| "busy".to_string())?;
    if guard.as_ref().is_some_and(|s| s.client_id != client_id) {
        *guard = None;
    }
    if let Some(session) = guard.as_mut() {
        if send_activity(session, &activity).is_ok() {
            return Ok(());
        }
        *guard = None;
    }
    let mut session = connect(&client_id)?;
    send_activity(&mut session, &activity)?;
    *guard = Some(session);
    Ok(())
}

#[command]
pub async fn discord_set_activity(client_id: String, activity: Value) -> Result<(), String> {
    let id = client_id.trim().to_string();
    if id.is_empty() || !id.chars().all(|c| c.is_ascii_digit()) {
        return Err("Missing Discord application id".into());
    }
    tokio::task::spawn_blocking(move || set_blocking(id, activity)).await.map_err(|e| e.to_string())?
}

#[command]
pub async fn discord_disconnect() -> Result<(), String> {
    tokio::task::spawn_blocking(|| {
        if let Ok(mut guard) = SESSION.lock() {
            if let Some(session) = guard.as_mut() {
                let _ = send_activity(session, &Value::Null);
            }
            *guard = None;
        }
    })
    .await
    .map_err(|e| e.to_string())
}
