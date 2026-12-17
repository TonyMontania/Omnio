// Handler modules — one per grouping in `electron/handlers/`.
// Currently only `system` is ported (Fase B step 1); the rest arrive
// one module per step in the order defined in the Rust-migration plan.

pub mod data;
pub mod animethemes;
pub mod mediaserver;
pub mod readingserver;
pub mod metron;
pub mod listenbrainz;
pub mod concerts;
pub mod discogs_value;
pub mod itunes;
pub mod acoustid;
pub mod hardcover;
pub mod googlebooks;
pub mod calibre;
pub mod ereader;
pub mod deals;
pub mod compat;
pub mod speedrun;
pub mod touhou_records;
pub mod bgg;
pub mod tcg;
pub mod gog_galaxy;
pub mod steam_screenshots;
pub mod console_achievements;
pub mod discord;
pub mod desktop;
pub mod fetchers;
pub mod vgmdb;
pub mod gacha;
pub mod images;
pub mod install_scan;
pub mod notify;
pub mod playtime;
pub mod plugins;
pub mod storage;
pub mod sync;
pub mod system;
pub mod updates;
pub mod web_mirror;
