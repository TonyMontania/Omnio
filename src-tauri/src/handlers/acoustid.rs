// Recognises the album in a music folder by how its songs sound: a
// Chromaprint fingerprint of the first two minutes of a few tracks is
// looked up on AcoustID, which answers with the MusicBrainz recordings
// and albums it matches. Needs the user's free AcoustID application key.

use crate::net::{get_http_client, proxy_json, ProxyJsonOptions};
use crate::state::AppState;
use base64::Engine;
use reqwest::Method;
use rusty_chromaprint::{Configuration, FingerprintCompressor, Fingerprinter};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use symphonia::core::audio::SampleBuffer;
use symphonia::core::codecs::{DecoderOptions, CODEC_TYPE_NULL};
use symphonia::core::errors::Error as AudioError;
use symphonia::core::formats::FormatOptions;
use symphonia::core::io::MediaSourceStream;
use symphonia::core::meta::MetadataOptions;
use symphonia::core::probe::Hint;
use tauri::{command, State};

/// AcoustID fingerprints cover the start of a song, like fpcalc.
const FINGERPRINT_SECONDS: u64 = 120;
const DECODABLE: &[&str] = &["mp3", "flac", "m4a", "mp4", "aac", "ogg", "oga", "wav"];
const TRACKS_PER_ALBUM: usize = 3;

pub struct Print {
    pub fingerprint: String,
    pub duration: u64,
}

/// Fingerprint of an audio file and its length in seconds.
pub fn fingerprint_file(path: &Path) -> Result<Print, String> {
    let file = std::fs::File::open(path).map_err(|e| e.to_string())?;
    let mut hint = Hint::new();
    if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
        hint.with_extension(ext);
    }
    let mss = MediaSourceStream::new(Box::new(file), Default::default());
    let probed = symphonia::default::get_probe()
        .format(&hint, mss, &FormatOptions::default(), &MetadataOptions::default())
        .map_err(|e| format!("Can't read {}: {e}", path.display()))?;
    let mut format = probed.format;
    let track = format.tracks().iter().find(|t| t.codec_params.codec != CODEC_TYPE_NULL).ok_or("No audio track")?;
    let track_id = track.id;
    let known_frames = track.codec_params.n_frames;
    let mut decoder = symphonia::default::get_codecs()
        .make(&track.codec_params, &DecoderOptions::default())
        .map_err(|e| format!("Unsupported audio in {}: {e}", path.display()))?;

    let config = Configuration::preset_test2();
    let mut printer = Fingerprinter::new(&config);
    let mut rate = 0u32;
    let mut frames = 0u64;
    let mut started = false;
    loop {
        let packet = match format.next_packet() {
            Ok(p) => p,
            Err(AudioError::IoError(e)) if e.kind() == std::io::ErrorKind::UnexpectedEof => break,
            Err(AudioError::ResetRequired) => break,
            Err(e) => return Err(e.to_string()),
        };
        if packet.track_id() != track_id {
            continue;
        }
        let decoded = match decoder.decode(&packet) {
            Ok(d) => d,
            Err(AudioError::DecodeError(_)) => continue,
            Err(e) => return Err(e.to_string()),
        };
        let spec = *decoded.spec();
        let count = decoded.frames() as u64;
        if !started {
            rate = spec.rate;
            printer.start(spec.rate, spec.channels.count() as u32).map_err(|_| "Unsupported sample rate".to_string())?;
            started = true;
        }
        let limit = FINGERPRINT_SECONDS * rate as u64;
        if frames < limit {
            let mut buf = SampleBuffer::<i16>::new(decoded.capacity() as u64, spec);
            buf.copy_interleaved_ref(decoded);
            printer.consume(buf.samples());
        } else if known_frames.is_some() {
            break;
        }
        frames += count;
    }
    if !started || rate == 0 {
        return Err("No audio decoded".into());
    }
    printer.finish();
    let compressed = FingerprintCompressor::from(&config).compress(printer.fingerprint());
    Ok(Print {
        fingerprint: base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(compressed),
        duration: known_frames.unwrap_or(frames) / rate as u64,
    })
}

fn audio_files(dir: &Path, depth: u8, out: &mut Vec<PathBuf>) {
    let Ok(entries) = std::fs::read_dir(dir) else { return };
    let mut entries: Vec<_> = entries.flatten().map(|e| e.path()).collect();
    entries.sort();
    for p in entries {
        if p.is_dir() {
            if depth > 0 {
                audio_files(&p, depth - 1, out);
            }
        } else if p.extension().and_then(|e| e.to_str()).map(|e| DECODABLE.contains(&e.to_ascii_lowercase().as_str())).unwrap_or(false) {
            out.push(p);
        }
    }
}

/// A few tracks spread over the album: the first, one from the middle, the last.
pub fn sample_tracks(files: &[PathBuf]) -> Vec<PathBuf> {
    let n = files.len();
    let mut picks: Vec<usize> = match n {
        0 => vec![],
        1..=TRACKS_PER_ALBUM => (0..n).collect(),
        _ => vec![0, n / 2, n - 1],
    };
    picks.dedup();
    picks.into_iter().map(|i| files[i].clone()).collect()
}

/// AcoustID answers for a few tracks of the album in a folder.
#[command]
pub async fn acoustid_album(key: String, folder: String, state: State<'_, AppState>) -> Result<Value, String> {
    if key.trim().is_empty() {
        return Err("Add your AcoustID key in Settings → Integrations".into());
    }
    let mut files = Vec::new();
    audio_files(Path::new(&folder), 2, &mut files);
    let picks = sample_tracks(&files);
    if picks.is_empty() {
        return Err("No songs Omnio can read in this folder (MP3, FLAC, M4A, AAC, OGG or WAV)".into());
    }
    let client = get_http_client(&state);
    let mut answers = Vec::new();
    for path in picks {
        let print = match tokio::task::spawn_blocking(move || fingerprint_file(&path)).await {
            Ok(Ok(p)) => p,
            _ => continue,
        };
        let body = format!(
            "format=json&client={}&duration={}&meta=recordings+releasegroups+releases+compress&fingerprint={}",
            key.trim(),
            print.duration,
            print.fingerprint
        );
        let opts = ProxyJsonOptions {
            method: Method::POST,
            headers: vec![("Content-Type", "application/x-www-form-urlencoded")],
            body: Some(body),
            http_error_prefix: "AcoustID",
        };
        let v = proxy_json(&client, "https://api.acoustid.org/v2/lookup", opts).await?;
        if v.get("status").and_then(Value::as_str) == Some("error") {
            let msg = v.pointer("/error/message").and_then(Value::as_str).unwrap_or("AcoustID error");
            return Err(format!("AcoustID: {msg}"));
        }
        answers.push(json!({ "results": v.get("results").cloned().unwrap_or(Value::Array(vec![])) }));
        // AcoustID asks for at most three requests a second.
        tokio::time::sleep(std::time::Duration::from_millis(350)).await;
    }
    if answers.is_empty() {
        return Err("Couldn't read the songs in this folder".into());
    }
    Ok(Value::Array(answers))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn samples_spread_over_the_album() {
        let files: Vec<PathBuf> = (1..=10).map(|i| PathBuf::from(format!("{i:02}.mp3"))).collect();
        let names: Vec<String> = sample_tracks(&files).iter().map(|p| p.display().to_string()).collect();
        assert_eq!(names, ["01.mp3", "06.mp3", "10.mp3"]);
        assert_eq!(sample_tracks(&files[..2]).len(), 2);
    }

    #[test]
    fn fingerprints_a_generated_tone() {
        // One second of a 440 Hz tone, written as a WAV file.
        let dir = std::env::temp_dir().join(format!("omnio-acoustid-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("tone.wav");
        let rate = 11025u32;
        let samples: Vec<i16> = (0..rate * 3).map(|i| ((i as f32 * 440.0 * std::f32::consts::TAU / rate as f32).sin() * 8000.0) as i16).collect();
        let mut wav = Vec::new();
        let data_len = (samples.len() * 2) as u32;
        wav.extend_from_slice(b"RIFF");
        wav.extend_from_slice(&(36 + data_len).to_le_bytes());
        wav.extend_from_slice(b"WAVEfmt ");
        wav.extend_from_slice(&16u32.to_le_bytes());
        wav.extend_from_slice(&1u16.to_le_bytes());
        wav.extend_from_slice(&1u16.to_le_bytes());
        wav.extend_from_slice(&rate.to_le_bytes());
        wav.extend_from_slice(&(rate * 2).to_le_bytes());
        wav.extend_from_slice(&2u16.to_le_bytes());
        wav.extend_from_slice(&16u16.to_le_bytes());
        wav.extend_from_slice(b"data");
        wav.extend_from_slice(&data_len.to_le_bytes());
        for s in samples {
            wav.extend_from_slice(&s.to_le_bytes());
        }
        std::fs::write(&path, wav).unwrap();
        let print = fingerprint_file(&path).unwrap();
        assert_eq!(print.duration, 3);
        assert!(!print.fingerprint.is_empty());
        let _ = std::fs::remove_dir_all(dir);
    }
}
