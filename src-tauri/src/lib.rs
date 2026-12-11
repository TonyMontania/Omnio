// Omnio Tauri POC — app setup, shared by the desktop binary (main.rs)
// and the Android build (mobile_entry_point).
//
// This is the equivalent of `electron/main.ts` (post-Fase-1.2 slim
// version, 132 LoC): app lifecycle + register every ported handler.
// The bulk of the work lives in `handlers/*.rs`, mirroring
// `electron/handlers/*.ts` one-to-one so future ports can be diffed
// side by side.
//
// State that Electron kept in module-scope closures (proxy URL, search
// cache) lives in `state::AppState`, threaded through every command via
// `tauri::State<AppState>`. Rust makes the shared mutability explicit;
// Electron just captured it.

mod asset_protocol;
mod thumbs;
mod handlers;
mod net;
mod asset_layout;
mod paths;
mod reveal;
mod schemas;
mod state;
mod util;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_shell::init())
        .manage(AppState::default())
        // `omnio-asset://<category>/<kind>/<file>` serves files out of
        // `assets_root` — same protocol the Electron main registers.
        // Renderer `<img src="omnio-asset://...">` tags Just Work under
        // Tauri after this line lands.
        .register_uri_scheme_protocol("omnio-asset", asset_protocol::handle)
        // Scaling a big picture takes a moment: off the webview's thread.
        .register_asynchronous_uri_scheme_protocol("omnio-thumb", |_ctx, req, responder| {
            tauri::async_runtime::spawn_blocking(move || responder.respond(thumbs::handle(req)));
        })
        // Offline copies of the gacha pages' web files, keeping their folders.
        .register_asynchronous_uri_scheme_protocol("omnio-web", |_ctx, req, responder| {
            tauri::async_runtime::spawn_blocking(move || responder.respond(handlers::web_mirror::handle(req)));
        })
        .setup(|app| {
            // Storage-root + on-disk layout has to wait until the
            // AppHandle exists (only then can we ask Tauri for
            // app_data_dir on non-packaged builds). Every downstream
            // command / helper reads from paths::get() from here on.
            //
            // `expect` is the right escape hatch here — a failure to
            // resolve app_data_dir at boot means we can't operate at
            // all, and there is no meaningful recovery path.
            paths::init(app.handle()).expect("paths::init failed at boot");

            // The Quick add shortcut is registered later, from Settings.
            #[cfg(desktop)]
            app.handle().plugin(tauri_plugin_global_shortcut::Builder::new().build())?;
            // Started by Windows with "start minimized", and a moved portable copy.
            #[cfg(desktop)]
            handlers::desktop::on_launch(app.handle());

            // Leftovers from an in-app update (old portable exe,
            // downloaded installers) are cleared on the next start.
            handlers::updates::cleanup_after_update(app.handle());

            // Runs before the renderer ever calls `data:load`, so the
            // first `data:load` sees the moved files.
            let root = paths::get().storage_root.clone();
            tauri::async_runtime::block_on(async move {
                paths::migrate_from_install_dir(&root).await;
                paths::move_caches_out_of_data(paths::get()).await;
            });
            Ok(())
        })
        // Every command listed here mirrors one `typedHandle(...)` in
        // `electron/handlers/system.ts`. Command names use snake_case
        // because Tauri command routing splits on `_`, not on `:` —
        // the renderer-side `invoke()` will translate
        // `'proxy:apply'` → `'proxy_apply'` in Fase C.
        // With the tray icon on, closing the window keeps Omnio in the tray.
        .on_window_event(|window, event| {
            #[cfg(desktop)]
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" && handlers::desktop::CLOSE_TO_TRAY.load(std::sync::atomic::Ordering::SeqCst) {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
            #[cfg(mobile)]
            let _ = (window, event);
        })
        .invoke_handler(tauri::generate_handler![
            handlers::desktop::desktop_set_tray,
            handlers::desktop::desktop_set_quick_add_shortcut,
            handlers::desktop::desktop_autostart_get,
            handlers::desktop::desktop_set_zoom,
            handlers::desktop::desktop_autostart_set,
            handlers::system::proxy_apply,
            handlers::system::cache_clear_searches,
            handlers::system::item_export_json,
            handlers::system::library_export_text,
            handlers::system::library_save_text_to,
            handlers::system::system_reveal,
            handlers::system::fs_list_dir,
            handlers::system::fs_common_locations,
            handlers::system::fs_path_info,
            handlers::system::fs_mkdir,
            handlers::system::fs_read_text_file,
            handlers::system::music_scan_folder,
            handlers::system::dialog_pick_directory,
            handlers::system::dialog_pick_files,
            handlers::system::export_site,
            handlers::system::export_csv,
            handlers::system::export_vault,
            handlers::storage::storage_root,
            handlers::storage::storage_copy_data_to,
            handlers::storage::storage_clean_orphan_assets,
            handlers::storage::storage_import_assets_from,
            handlers::storage::storage_cleanup_migration_artifacts,
            handlers::storage::storage_rename_all_assets,
            handlers::data::data_save,
            handlers::data::data_load,
            handlers::data::data_list_backups,
            handlers::data::data_restore_backup,
            handlers::images::image_save,
            handlers::images::image_delete,
            handlers::images::image_download,
            handlers::images::asset_blob_save,
            handlers::images::asset_blob_save_from_path,
            handlers::images::image_read_path,
            handlers::images::image_fetch_url,
            handlers::animethemes::animethemes_lookup,
            handlers::mediaserver::mediaserver_library,
            handlers::readingserver::readingserver_library,
            handlers::fetchers::wikipedia_es_wikitext,
            handlers::metron::metron_get,
            handlers::listenbrainz::listenbrainz_top_releases,
            handlers::concerts::concerts_upcoming,
            handlers::discogs_value::discogs_collection_value,
            handlers::discogs_value::discogs_release_stats,
            handlers::itunes::itunes_albums,
            handlers::acoustid::acoustid_album,
            handlers::hardcover::hardcover_query,
            handlers::googlebooks::googlebooks_search,
            handlers::googlebooks::googlebooks_volume,
            handlers::calibre::calibre_library,
            handlers::ereader::ereader_read,
            handlers::deals::deals_prices,
            handlers::compat::compat_lookup,
            handlers::speedrun::speedrun_pbs,
            handlers::touhou_records::touhou_world_records,
            handlers::bgg::bgg_get,
            handlers::tcg::tcg_search,
            handlers::tcg::tcg_card,
            handlers::gog_galaxy::gog_galaxy_library,
            handlers::steam_screenshots::steam_screenshots,
            handlers::discord::discord_set_activity,
            handlers::discord::discord_disconnect,
            handlers::images::asset_blob_delete,
            handlers::images::asset_blob_reveal,
            handlers::images::storage_audit_broken_assets,
            handlers::images::storage_clear_asset_ref,
            handlers::images::storage_clear_asset_refs,
            handlers::updates::updates_check,
            handlers::updates::updates_install_kind,
            handlers::updates::updates_open_url,
            handlers::updates::updates_download,
            handlers::updates::updates_reveal,
            handlers::updates::updates_apply,
            // Fetchers — 28 commands across 17 sources
            handlers::fetchers::sgdb_search,
            handlers::fetchers::sgdb_assets,
            handlers::fetchers::jikan_search,
            handlers::fetchers::kitsu_search,
            handlers::fetchers::bangumi_search,
            handlers::fetchers::shikimori_search,
            handlers::web_mirror::gacha_mirror,
            handlers::web_mirror::gacha_offline_save,
            handlers::web_mirror::gacha_offline_load,
            handlers::fetchers::mangadex_search,
            handlers::fetchers::mangadex_covers,
            handlers::fetchers::comicvine_search,
            handlers::fetchers::comicvine_volume,
            handlers::fetchers::mb_search,
            handlers::fetchers::mb_release_group_releases,
            handlers::fetchers::mb_release_group_details,
            handlers::fetchers::mb_artist_search,
            handlers::fetchers::mb_artist,
            handlers::fetchers::wikidata_entities,
            handlers::fetchers::wikipedia_wikitext,
            handlers::fetchers::fandom_page_images,
            handlers::gacha::gacha_find_history_url,
            handlers::gacha::gacha_fetch_history,
            handlers::gacha::gacha_fetch_json,
            handlers::gacha::arknights_operator,
        handlers::gacha::arknights_operators,
            handlers::fetchers::vgmdb_search,
            handlers::fetchers::vgmdb_album,
            handlers::fetchers::igdb_search,
            handlers::fetchers::tmdb_search,
            handlers::fetchers::tmdb_details,
            handlers::fetchers::anilist_search,
            handlers::fetchers::anilist_franchise,
            handlers::fetchers::steam_library,
            handlers::fetchers::steam_achievements,
            handlers::fetchers::steam_player_achievements,
            handlers::fetchers::ra_game_progress,
            handlers::console_achievements::psn_titles,
            handlers::console_achievements::psn_trophies,
            handlers::console_achievements::xbox_titles,
            handlers::console_achievements::xbox_achievements,
            handlers::fetchers::openlibrary_search,
            handlers::fetchers::openlibrary_work,
            handlers::fetchers::vndb_search,
            handlers::fetchers::vndb_detail,
            handlers::fetchers::vndb_characters,
            handlers::fetchers::vndb_releases,
            handlers::fetchers::discogs_collection,
            handlers::fetchers::lrclib_track,
            handlers::fetchers::anidb_anime,
            handlers::fetchers::anidb_download_titles,
            handlers::fetchers::anidb_search_titles,
            handlers::fetchers::pcgw_search,
            handlers::fetchers::pcgw_save_paths,
            handlers::fetchers::lastfm_top_albums,
            handlers::fetchers::lastfm_album_info,
            handlers::fetchers::artist_images_search,
            handlers::fetchers::anilist_airing,
            handlers::fetchers::anilist_season,
            handlers::fetchers::vndb_user_list,
            handlers::fetchers::anilist_user_list,
            handlers::fetchers::mal_user_list,
            handlers::fetchers::shikimori_user_list,
            handlers::fetchers::kitsu_user_list,
            handlers::fetchers::mangaupdates_search,
            handlers::fetchers::mangaupdates_series,
            handlers::fetchers::omdb_ratings,
            handlers::fetchers::tmdb_collection,
            handlers::fetchers::tmdb_person_movies,
            handlers::fetchers::tmdb_watch_providers,
            handlers::fetchers::tmdb_trailer,
            handlers::fetchers::tvmaze_search,
            handlers::fetchers::tvmaze_show,
            handlers::fetchers::setlistfm_search,
            handlers::notify::notify_desktop,
            handlers::playtime::playtime_watch,
            handlers::sync::sync_server_set,
            handlers::sync::sync_discover,
            handlers::sync::sync_remote,
            handlers::sync::sync_assets,
            // Plugin sandbox — generic infra for locally-installed
            // renderer overlays under `src/categories/<slug>/`.
            handlers::install_scan::install_scan,
            handlers::plugins::plugin_data_load,
            handlers::plugins::plugin_data_save,
            handlers::plugins::plugin_asset_download,
            handlers::plugins::plugin_asset_save_data_url,
            handlers::plugins::plugin_asset_read_data_url,
            handlers::plugins::plugin_asset_save_from_file,
            handlers::plugins::plugin_asset_delete,
            handlers::plugins::plugin_asset_rename,
            handlers::plugins::plugin_saves_list,
            handlers::plugins::plugin_saves_add,
            handlers::plugins::plugin_saves_delete,
            handlers::plugins::plugin_saves_open_folder,
            handlers::plugins::plugin_saves_reveal,
            handlers::plugins::plugin_saves_rename_folder,
            handlers::plugins::plugin_saves_delete_all,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
