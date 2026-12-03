// Channel → ordered arg-name list, mapping Electron's positional
// `invoke(channel, a, b)` to Tauri's `{ name: value }` object shape.
// A missing entry silently sends an empty payload, so every new
// command needs both a Rust registration AND a row here.

export const CHANNEL_ARG_NAMES: Record<string, string[]> = {
  // -- system --------------------------------------------------------
  'proxy:apply': ['url'],
  'cache:clear-searches': [],
  'item:export-json': ['item', 'suggestedName'],
  'dialog:pick-directory': ['title'],
  'dialog:pick-files': ['title'],
  'image:read-path': ['path'],
  'asset-blob:save-from-path': ['kind', 'categoryId', 'title', 'sourcePath'],
  'export:site': ['targetDir', 'htmlContent'],
  'export:csv': ['targetDir', 'files'],
  'library:export-text': ['body', 'suggestedName', 'filterLabel', 'extension'],
  'library:save-text-to': ['targetPath', 'body', 'overwrite'],
  'system:reveal': ['path'],
  'fs:list-dir': ['path', 'includeHidden'],
  'fs:common-locations': [],
  'fs:path-info': ['path'],
  'fs:mkdir': ['path'],
  'fs:read-text-file': ['path'],

  // -- storage -------------------------------------------------------
  'storage:root': [],
  'storage:copy-data-to': ['targetDir'],
  'storage:clean-orphan-assets': [],
  'storage:import-assets-from': ['sourceAssetsDir'],
  'storage:cleanup-migration-artifacts': [],
  'storage:rename-all-assets': [],

  // -- data ----------------------------------------------------------
  'data:save': ['data'],
  'data:load': [],
  'data:list-backups': [],
  'data:restore-backup': ['name'],

  // -- images / blob / broken-asset audit ---------------------------
  'image:save': ['categoryId', 'kind', 'dataUrl', 'basename'],
  'image:delete': ['rel'],
  'image:download': ['url', 'categoryId', 'kind', 'basename'],
  'asset-blob:save': ['kind', 'categoryId', 'title', 'filename', 'data'],
  'asset-blob:delete': ['rel'],
  'asset-blob:reveal': ['rel'],
  'storage:audit-broken-assets': [],
  'storage:clear-asset-ref': ['itemId', 'field', 'source'],
  'storage:clear-asset-refs': ['refs'],

  // -- updates -------------------------------------------------------
  'updates:check': ['currentVersion'],
  'updates:install-kind': [],
  'updates:open-url': ['url'],
  'updates:download': ['url', 'filename', 'sha256'],
  'updates:reveal': ['filePath'],
  'updates:apply': ['filePath', 'kind'],

  // -- fetchers -----------------------------------------------------
  'sgdb:search': ['apiKey', 'term'],
  'sgdb:assets': ['apiKey', 'kind', 'gameId'],
  'jikan:search': ['term', 'kind'],
  'kitsu:search': ['term', 'kind'],
  'mangadex:search': ['term'],
  'mangadex:covers': ['mangaId'],
  'comicvine:search': ['apiKey', 'term'],
  'comicvine:volume': ['apiKey', 'id'],
  'mb:search': ['term'],
  'mb:release-group-releases': ['releaseGroupId'],
  'mb:release-group-details': ['releaseGroupId', 'releaseId'],
  'mb:artist-search': ['term'],
  'mb:artist': ['mbid'],
  'wikidata:entities': ['ids', 'props', 'languages'],
  'wikipedia:wikitext': ['title'],
  'fandom:page-images': ['wiki', 'titles'],
  'gacha:find-history-url': ['game', 'dir'],
  'gacha:fetch-history': ['game', 'url', 'types', 'since'],
  'gacha:fetch-json': ['url'],
  'arknights:operator': ['name'],
  'arknights:operators': [],
  'vgmdb:search': ['term'],
  'vgmdb:album': ['link'],
  'igdb:search': ['clientId', 'clientSecret', 'term'],
  'tmdb:search': ['apiKey', 'term', 'kind'],
  'tmdb:details': ['apiKey', 'kind', 'id'],
  'anilist:search': ['term', 'kind'],
  'anilist:airing': ['ids'],
  'anilist:season': ['season', 'year', 'page'],
  'vndb:user-list': ['user'],
  'notify:desktop': ['title', 'body'],
  'playtime:watch': ['entries'],

  // -- PC <-> phone sync (handlers/sync.rs) ------------------------
  'sync:server-set': ['enabled', 'code'],
  'sync:discover': [],
  'sync:remote': ['address', 'code', 'method', 'path', 'body'],
  'sync:assets': ['address', 'code'],
  'steam:library': ['profileInput'],
  'steam:achievements': ['appid', 'language'],
  'steam:player-achievements': ['key', 'profile', 'appid'],
  'ra:game-progress': ['user', 'key', 'game'],
  'openlibrary:search': ['term'],
  'openlibrary:work': ['workKey'],
  'vndb:search': ['term'],
  'vndb:detail': ['id'],
  'vndb:characters': ['vnId'],
  'vndb:releases': ['vnId'],
  'discogs:collection': ['username', 'token'],
  'lrclib:track': ['trackName', 'artistName', 'albumName'],
  'anidb:anime': ['client', 'aid'],
  'anidb:download-titles': [],
  'anidb:search-titles': ['query', 'limit'],
  'pcgw:search': ['term'],
  'pcgw:save-paths': ['pageName'],
  'lastfm:top_albums': ['apiKey', 'username', 'limit', 'period'],
  'lastfm:album_info': ['apiKey', 'username', 'artist', 'album'],
  'artist:images-search': ['name'],
  'music:scan_folder': ['rootPath'],

  // -- plugin sandbox (generic infra for `src/categories/<slug>/`) --
  'install:scan': ['customRoots'],
  'plugin:data-load': ['slug'],
  'plugin:data-save': ['slug', 'data'],
  'plugin:asset-download': ['slug', 'kind', 'url', 'basename', 'referer', 'cookie'],
  'plugin:asset-save-data-url': ['slug', 'kind', 'dataUrl', 'basename'],
  'plugin:asset-read-data-url': ['slug', 'kind', 'filename'],
  'plugin:asset-save-from-file': ['slug', 'kind', 'sourcePath', 'basename'],
  'plugin:asset-delete': ['slug', 'kind', 'basename'],
  'plugin:asset-rename': ['slug', 'kind', 'oldBasename', 'newBasename'],
  'plugin:saves-list': ['slug', 'gameName'],
  'plugin:saves-add': ['slug', 'gameName'],
  'plugin:saves-delete': ['slug', 'gameName', 'fileName'],
  'plugin:saves-open-folder': ['slug', 'gameName'],
  'plugin:saves-reveal': ['slug', 'gameName', 'fileName'],
  'plugin:saves-rename-folder': ['slug', 'oldName', 'newName'],
  'plugin:saves-delete-all': ['slug', 'gameName'],
}

// 'storage:copy-data-to' → 'storage_copy_data_to' — collapse both `-`
// and `:` to the `snake_case` command name Rust exposes.
export function tauriCommandFor(channel: string): string {
  return channel.replace(/[-:]/g, '_')
}
