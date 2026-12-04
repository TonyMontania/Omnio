// `omnio-thumb://` — a small copy of a stored image for grids and lists.
//
// Covers and banners are stored as downloaded, some of them many
// megabytes; a grid of hundreds of cards only needs each one a few
// hundred pixels wide. The first time a picture is asked for at a width,
// it's scaled down and kept in the cache folder (JPEG, or lossless WebP
// when it has transparency); afterwards that copy is served. A copy is
// named after the file's path, size and date, so a replaced picture gets
// a new one. Pictures already small, animated GIFs and SVGs are served as
// they are.
//
// URI: `omnio-thumb://localhost/<asset path, percent-encoded>?w=<width>`
// (`http://omnio-thumb.localhost/...` on Windows), as `convertFileSrc`
// builds it.

use std::io::Cursor;
use std::path::{Path, PathBuf};
use std::sync::{Condvar, Mutex};

use image::{DynamicImage, GenericImageView, ImageFormat};
use sha1::{Digest, Sha1};
use tauri::http::{Request, Response, StatusCode};

/// The widths asked for are rounded up to one of these, so a few copies
/// serve every card size.
const WIDTHS: [u32; 4] = [240, 480, 720, 1080];
/// Files under this are served as they are: scaling them saves nothing.
const SMALL_FILE: u64 = 200 * 1024;

fn error(status: StatusCode) -> Response<Vec<u8>> {
    Response::builder().status(status).body(Vec::new()).expect("error response")
}

/// The asset path and width a request asks for.
pub fn parse(path: &str, query: Option<&str>) -> (String, u32) {
    let raw = path.trim_start_matches('/');
    let rel = urlencoding::decode(raw).map(|s| s.into_owned()).unwrap_or_else(|_| raw.to_string());
    let asked = query
        .and_then(|q| q.split('&').find_map(|kv| kv.strip_prefix("w=")))
        .and_then(|w| w.parse::<u32>().ok())
        .unwrap_or(480);
    (rel, bucket(asked))
}

/// The smallest kept width at least as wide as `asked`.
pub fn bucket(asked: u32) -> u32 {
    WIDTHS.iter().copied().find(|w| *w >= asked).unwrap_or(WIDTHS[WIDTHS.len() - 1])
}

fn cache_file(cache_dir: &Path, rel: &str, abs: &Path, width: u32) -> Option<PathBuf> {
    let meta = std::fs::metadata(abs).ok()?;
    let modified = meta.modified().ok()?.duration_since(std::time::UNIX_EPOCH).ok()?.as_secs();
    let key = format!("{rel}|{}|{modified}|{width}", meta.len());
    let hex: String = Sha1::digest(key.as_bytes()).iter().map(|b| format!("{b:02x}")).collect();
    Some(cache_dir.join("thumbs").join(&hex[..2]).join(hex))
}

/// Scales `img` down to `width` (never up) and encodes it: JPEG, or
/// lossless WebP to keep transparency.
pub fn encode(img: DynamicImage, width: u32) -> Option<(Vec<u8>, &'static str)> {
    let img = if img.width() > width { img.resize(width, u32::MAX, image::imageops::FilterType::Triangle) } else { img };
    let mut out = Cursor::new(Vec::new());
    if img.color().has_alpha() && has_transparency(&img) {
        img.to_rgba8().write_to(&mut out, ImageFormat::WebP).ok()?;
        Some((out.into_inner(), "image/webp"))
    } else {
        let enc = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out, 85);
        img.to_rgb8().write_with_encoder(enc).ok()?;
        Some((out.into_inner(), "image/jpeg"))
    }
}

fn has_transparency(img: &DynamicImage) -> bool {
    img.pixels().any(|(_, _, p)| p.0[3] < 255)
}

// Decoding a large picture takes a lot of memory; a few at a time.
static BUSY: Mutex<usize> = Mutex::new(0);
static FREE: Condvar = Condvar::new();
const AT_ONCE: usize = 3;

fn with_slot<T>(f: impl FnOnce() -> T) -> T {
    let mut n = BUSY.lock().unwrap_or_else(|e| e.into_inner());
    while *n >= AT_ONCE {
        n = FREE.wait(n).unwrap_or_else(|e| e.into_inner());
    }
    *n += 1;
    drop(n);
    let out = f();
    *BUSY.lock().unwrap_or_else(|e| e.into_inner()) -= 1;
    FREE.notify_one();
    out
}

fn ok(bytes: Vec<u8>, mime: &str) -> Response<Vec<u8>> {
    Response::builder()
        .status(StatusCode::OK)
        .header("Content-Type", mime)
        .header("Cache-Control", "public, max-age=86400")
        .body(bytes)
        .unwrap_or_else(|_| error(StatusCode::INTERNAL_SERVER_ERROR))
}

fn original(abs: &Path) -> Response<Vec<u8>> {
    match std::fs::read(abs) {
        Ok(bytes) => ok(bytes, mime_guess::from_path(abs).first_or_octet_stream().as_ref()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => error(StatusCode::NOT_FOUND),
        Err(_) => error(StatusCode::INTERNAL_SERVER_ERROR),
    }
}

/// Blocking: decodes and encodes. Run off the webview's thread.
pub fn handle(req: Request<Vec<u8>>) -> Response<Vec<u8>> {
    serve(&req, crate::util::safe_relative, &crate::paths::get().cache_dir)
}

/// `resolve` turns an asset path into the file, refusing what's outside the assets folder.
fn serve(req: &Request<Vec<u8>>, resolve: impl Fn(&str) -> Option<PathBuf>, cache_dir: &Path) -> Response<Vec<u8>> {
    let (rel, width) = parse(req.uri().path(), req.uri().query());
    let Some(abs) = resolve(&rel) else {
        return error(StatusCode::FORBIDDEN);
    };
    let Ok(meta) = std::fs::metadata(&abs) else {
        return error(StatusCode::NOT_FOUND);
    };
    let ext = abs.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase();
    if meta.len() < SMALL_FILE || matches!(ext.as_str(), "gif" | "svg" | "avif") {
        return original(&abs);
    }
    let Some(cached) = cache_file(cache_dir, &rel, &abs, width) else {
        return original(&abs);
    };
    for (ext, mime) in [("jpg", "image/jpeg"), ("webp", "image/webp")] {
        if let Ok(bytes) = std::fs::read(cached.with_extension(ext)) {
            return ok(bytes, mime);
        }
    }
    let made = with_slot(|| image::open(&abs).ok().and_then(|img| encode(img, width)));
    let Some((bytes, mime)) = made else {
        // Not a picture this can read: the file itself.
        return original(&abs);
    };
    let ext = if mime == "image/webp" { "webp" } else { "jpg" };
    if let Some(dir) = cached.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    let _ = std::fs::write(cached.with_extension(ext), &bytes);
    ok(bytes, mime)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_path_and_rounds_the_width_up() {
        assert_eq!(parse("/Games%2FHollow%20Knight%2FCover.png", Some("w=300")), ("Games/Hollow Knight/Cover.png".to_string(), 480));
        assert_eq!(parse("/a.jpg", None).1, 480);
        assert_eq!(parse("/a.jpg", Some("w=5000")).1, 1080);
        assert_eq!(bucket(200), 240);
    }

    #[test]
    fn scales_down_and_keeps_transparency_only_when_there_is_some() {
        let opaque = DynamicImage::ImageRgba8(image::RgbaImage::from_pixel(2000, 1000, image::Rgba([10, 20, 30, 255])));
        let (bytes, mime) = encode(opaque, 480).unwrap();
        assert_eq!(mime, "image/jpeg");
        assert_eq!(image::load_from_memory(&bytes).unwrap().dimensions(), (480, 240));

        let clear = DynamicImage::ImageRgba8(image::RgbaImage::from_pixel(1000, 1000, image::Rgba([0, 0, 0, 0])));
        let (bytes, mime) = encode(clear, 240).unwrap();
        assert_eq!(mime, "image/webp");
        assert_eq!(image::load_from_memory(&bytes).unwrap().dimensions(), (240, 240));

        // Never made bigger.
        let small = DynamicImage::ImageRgb8(image::RgbImage::new(100, 50));
        assert_eq!(image::load_from_memory(&encode(small, 480).unwrap().0).unwrap().dimensions(), (100, 50));
    }

    #[test]
    fn serves_a_small_copy_and_keeps_it() {
        let root = std::env::temp_dir().join(format!("omnio-thumbs-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        let assets = root.join("assets");
        let cache = root.join("cache");
        let dir = assets.join("Thumb test");
        std::fs::create_dir_all(&dir).unwrap();
        // Noise, so the file is big like a real cover.
        let mut seed = 7u32;
        let big = image::RgbImage::from_fn(1600, 1000, |_, _| {
            seed = seed.wrapping_mul(1_103_515_245).wrapping_add(12_345);
            image::Rgb([(seed >> 16) as u8, (seed >> 8) as u8, seed as u8])
        });
        big.save(dir.join("Big cover.png")).unwrap();
        let small = image::RgbImage::new(40, 40);
        small.save(dir.join("Tiny.png")).unwrap();

        let resolve = |rel: &str| (!rel.contains("..")).then(|| assets.join(rel));
        let get = |path: &str| serve(&Request::builder().uri(format!("http://omnio-thumb.localhost/{path}")).body(Vec::new()).unwrap(), resolve, &cache);
        let first = get("Thumb%20test%2FBig%20cover.png?w=300");
        assert_eq!(first.status(), StatusCode::OK);
        assert_eq!(first.headers()["Content-Type"], "image/jpeg");
        assert_eq!(image::load_from_memory(first.body()).unwrap().dimensions(), (480, 300));
        assert!(first.body().len() < std::fs::metadata(dir.join("Big cover.png")).unwrap().len() as usize / 10);
        // Kept: the second time it's the same bytes, from the cache.
        assert_eq!(get("Thumb%20test%2FBig%20cover.png?w=300").body(), first.body());

        // Small files come as they are; nothing outside the assets folder.
        assert_eq!(get("Thumb%20test%2FTiny.png").headers()["Content-Type"], "image/png");
        assert_eq!(get("..%2F..%2Fsecret.txt").status(), StatusCode::FORBIDDEN);
        assert_eq!(get("Thumb%20test%2FNope.png").status(), StatusCode::NOT_FOUND);
        let _ = std::fs::remove_dir_all(&root);
    }
}
