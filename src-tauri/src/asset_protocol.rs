use crate::util::safe_relative;

use tauri::UriSchemeContext;
use tauri::http::{Request, Response, StatusCode};
use tauri::Wry;

fn build_error(status: StatusCode) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .body(Vec::new())
        .expect("build error response")
}

pub fn handle(_ctx: UriSchemeContext<'_, Wry>, req: Request<Vec<u8>>) -> Response<Vec<u8>> {
    let uri = req.uri();
    let host = uri.host().unwrap_or("");
    let path = uri.path();
    let rel_encoded = if host.is_empty() {
        path.trim_start_matches('/').to_string()
    } else {
        format!("{host}{path}")
    };
    let rel = match urlencoding::decode(&rel_encoded) {
        Ok(s) => s.into_owned(),
        Err(_) => rel_encoded,
    };

    let Some(abs) = safe_relative(&rel) else {
        return build_error(StatusCode::FORBIDDEN);
    };

    let bytes = match std::fs::read(&abs) {
        Ok(b) => b,
        Err(err) => {
            let status = if err.kind() == std::io::ErrorKind::NotFound {
                StatusCode::NOT_FOUND
            } else {
                StatusCode::INTERNAL_SERVER_ERROR
            };
            return build_error(status);
        }
    };

    let mime = mime_guess::from_path(&abs)
        .first_or_octet_stream()
        .as_ref()
        .to_string();

    Response::builder()
        .status(StatusCode::OK)
        .header("Content-Type", mime)
        .header("Cache-Control", "public, max-age=86400")
        .body(bytes)
        .unwrap_or_else(|_| build_error(StatusCode::INTERNAL_SERVER_ERROR))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn stitch(host: &str, path: &str) -> String {
        if host.is_empty() {
            path.trim_start_matches('/').to_string()
        } else {
            format!("{host}{path}")
        }
    }

    #[test]
    fn stitches_host_and_path() {
        assert_eq!(stitch("games", "/cover/x.jpg"), "games/cover/x.jpg");
        assert_eq!(stitch("", "/games/cover/x.jpg"), "games/cover/x.jpg");
        assert_eq!(stitch("music", "/edition/deluxe.png"), "music/edition/deluxe.png");
    }

    #[test]
    fn percent_decode_spaces() {
        let decoded = urlencoding::decode("Metro%202033%20cover.jpg").unwrap();
        assert_eq!(decoded, "Metro 2033 cover.jpg");
    }
}
