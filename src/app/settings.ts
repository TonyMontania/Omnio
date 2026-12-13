// The app-wide Settings shape, its defaults and the theme / accent options.

import type { CustomStatusMap } from './customStatuses'
import type { LibraryDefaults } from './libraryDefaults'
import type {
  AnimeStatus, BookStatus, FranchiseGraph, FranchiseSection, GameField, GameSource, GameStatus,
  MangaStatus, Ownership, Platform, SeriesStatus, VisualNovelStatus,
  MusicField, MangaField, MovieField, AnimeField, SeriesField, BookField, VnField, CollectionField,
} from '../types'
import {
  DEFAULT_GAME_FIELDS, DEFAULT_MUSIC_FIELDS, DEFAULT_MANGA_FIELDS, DEFAULT_MOVIE_FIELDS,
  DEFAULT_ANIME_FIELDS, DEFAULT_SERIES_FIELDS, DEFAULT_BOOK_FIELDS, DEFAULT_VN_FIELDS, DEFAULT_COLLECTION_FIELDS,
} from '../types'
import type { LibraryCustomFieldDef } from '../types/customFields'
import type { PinLock } from '../utils/pinLock'
import type { DateOrder, WeekStart } from '../utils/datePrefs'
import type { MediaServerConnection } from '../utils/mediaServer'
import type { ReadingServerConnection } from '../utils/readingServer'
import type { ReadingOrder } from '../utils/readingOrder'
import { t, type Language } from '../i18n'
import type { Layout } from './library'

export type ThemeName = 'dark' | 'light' | 'dark-amoled' | 'nord' | 'gruvbox-dark' | 'solarized-dark' | 'dracula' | 'tokyo-night' | 'catppuccin' | 'rose-pine' | 'everforest'
export type AccentName = 'default' | 'amber' | 'red' | 'blue' | 'green' | 'purple' | 'teal' | 'pink' | 'custom'

export const THEME_OPTIONS: { value: ThemeName; label: string; family: string; swatch: string[] }[] = [
  { value: 'dark', label: t('Dark'), family: t('Original'), swatch: ['#14151a', '#1b1c23', '#c9a227'] },
  { value: 'light', label: t('Light'), family: t('Original'), swatch: ['#f5f3ee', '#ffffff', '#a8791b'] },
  { value: 'dark-amoled', label: 'AMOLED', family: t('Original'), swatch: ['#000000', '#0a0a0a', '#c9a227'] },
  { value: 'nord', label: t('Nord'), family: t('Cool'), swatch: ['#2e3440', '#3b4252', '#88c0d0'] },
  { value: 'tokyo-night', label: 'Tokyo Night', family: t('Cool'), swatch: ['#1a1b26', '#24283b', '#7aa2f7'] },
  { value: 'solarized-dark', label: t('Solarized'), family: t('Cool'), swatch: ['#002b36', '#073642', '#b58900'] },
  { value: 'dracula', label: t('Dracula'), family: t('Vibrant'), swatch: ['#282a36', '#44475a', '#bd93f9'] },
  { value: 'catppuccin', label: t('Catppuccin'), family: t('Vibrant'), swatch: ['#1e1e2e', '#313244', '#cba6f7'] },
  { value: 'rose-pine', label: 'Rosé Pine', family: t('Vibrant'), swatch: ['#191724', '#26233a', '#ebbcba'] },
  { value: 'gruvbox-dark', label: t('Gruvbox'), family: t('Warm'), swatch: ['#282828', '#3c3836', '#d79921'] },
  { value: 'everforest', label: t('Everforest'), family: t('Warm'), swatch: ['#2d353b', '#3d484d', '#a7c080'] },
]

export const ACCENT_OPTIONS: { value: AccentName; label: string; swatch: string }[] = [
  { value: 'default', label: t('Theme default'), swatch: 'transparent' },
  { value: 'amber', label: t('Amber'), swatch: '#c9a227' },
  { value: 'red', label: t('Red'), swatch: '#d9695f' },
  { value: 'blue', label: t('Blue'), swatch: '#5b9bd5' },
  { value: 'green', label: t('Green'), swatch: '#7fb77e' },
  { value: 'purple', label: t('Purple'), swatch: '#a284d9' },
  { value: 'teal', label: t('Teal'), swatch: '#4fb4a5' },
  { value: 'pink', label: t('Pink'), swatch: '#d97ea0' },
]

export type DensityName = 'comfortable' | 'compact'
export type StartupCategoryMode = 'last' | 'first' | 'home' | 'library' | 'view'
/** Views the app can open on startup besides a library. */
export const STARTUP_VIEWS = ['calendar', 'stats', 'playlists', 'arcade', 'gacha'] as const
export type StartupView = typeof STARTUP_VIEWS[number]
export type MotionMode = 'auto' | 'reduced'

export interface Settings {
  defaultLayout: Layout
  language?: Language
  confirmDelete: boolean
  theme: ThemeName
  accent: AccentName
  density: DensityName
  motion: MotionMode
  // More contrast for faint text and borders; auto follows the system setting.
  contrast?: 'auto' | 'more'
  // Game controller navigation; on unless turned off.
  gamepad?: boolean
  // Discord Rich Presence: off (default), only games running, or also what's open.
  discordPresence?: 'off' | 'playing' | 'all'
  // A Discord application id of the user's own, instead of Omnio's.
  discordAppId?: string
  startupCategory: StartupCategoryMode
  /** The library ('library') or view ('view') to open on startup. */
  startupTarget?: string
  lastCategory?: string
  welcomeShown?: boolean
  enabledCategories?: string[]
  /** Every library the app has offered so far, so new ones get turned on once. */
  knownCategories?: string[]
  gameFields: Record<GameField, boolean>
  musicFields: Record<MusicField, boolean>
  mangaFields: Record<MangaField, boolean>
  movieFields: Record<MovieField, boolean>
  animeFields: Record<AnimeField, boolean>
  seriesFields: Record<SeriesField, boolean>
  bookFields: Record<BookField, boolean>
  vnFields: Record<VnField, boolean>
  collectionFields: Record<CollectionField, boolean>
  // Last sort mode the user picked per category. Restored on switch so
  // "Rating" stays as your preference in Games without leaking into Music.
  categorySortModes?: Record<string, string>
  rememberCategorySort?: boolean
  /** Sort and view each library opens with, by category id. */
  libraryDefaults?: Record<string, LibraryDefaults>
  // Your own statuses per library, each counting as one of the library's statuses.
  customStatuses?: CustomStatusMap
  // PC side of phone sync: whether this PC accepts syncs, and the code
  // the phone has to send. Never synced itself (settings stay per device).
  syncServer?: { enabled: boolean; code: string }
  // Phone side: the PC last synced with.
  syncRemote?: { address: string; code: string; name?: string; lastSyncAt?: number }
  // Card-grid zoom. sm = denser, md = default, lg / xl = bigger covers.
  // Applies globally so every library respects the same preference.
  cardZoom?: 'sm' | 'md' | 'lg' | 'xl'
  /** Grid card size in pixels (see app/cardSize); replaces cardZoom once set. */
  cardSize?: number
  sgdbApiKey?: string
  // Achievement progress from the player's own accounts: Steam Web API
  // key + profile (URL, id or custom name), RetroAchievements username +
  // web API key. achievementAutoSync refreshes a game's unlocks when its
  // page opens (default on).
  steamApiKey?: string
  steamProfile?: string
  raUsername?: string
  raApiKey?: string
  /** PlayStation NPSSO token (unofficial trophy API) and OpenXBL key, for trophies and Xbox achievements. */
  psnNpsso?: string
  /** speedrun.com username, for personal bests. */
  speedrunUser?: string
  xboxApiKey?: string
  achievementAutoSync?: boolean
  /** Opening a Steam-linked game copies in the screenshots Steam took of it. Off by default. */
  steamScreenshotsAuto?: boolean
  tmdbApiKey?: string
  omdbApiKey?: string
  /** IsThereAnyDeal key: wishlist prices from more stores, in the currency of priceCountry. */
  itadApiKey?: string
  /** Two-letter country for IsThereAnyDeal prices ("US", "AR"…). */
  priceCountry?: string
  /** Desktop notification when a wishlist game gets cheaper. On unless set to false. */
  notifyPriceDrops?: boolean
  /** The Plex / Jellyfin / Kodi server the watched sync last read from. */
  mediaServer?: MediaServerConnection
  /** The Komga / Kavita server the series import last read from. */
  readingServer?: ReadingServerConnection
  notifyNewEpisodes?: boolean
  /** Quick add looks the title up and fills in what's empty. On unless set to false. */
  autoFillOnAdd?: boolean
  /** Desktop: an icon in the system tray; closing the window keeps Omnio running there. */
  trayIcon?: boolean
  /** Desktop: system-wide shortcut that opens Quick add ("Ctrl+Alt+A"); empty or unset = none. */
  quickAddShortcut?: string
  /** Blurs titles of episodes and chapters you haven't reached yet. */
  hideSpoilers?: boolean
  /** Blurs covers of adult titles until hovered. */
  blurAdultCovers?: boolean
  /** Asks for a PIN when Omnio opens; only its salted hash is kept. */
  pinLock?: PinLock
  /** Minutes without use before Omnio locks again; 0 or unset = only when it opens. */
  pinLockAfter?: number
  /** First day of calendars and weekly grids; auto follows the language. */
  weekStart?: WeekStart
  /** Style rules of the user's own, added after the theme. */
  customCss?: string
  /** False = keep the custom CSS saved but don't apply it. */
  customCssEnabled?: boolean
  /** The colour picked when accent is "custom" (#rrggbb). */
  accentColor?: string
  /** Open titles in a pane beside the library instead of over it. */
  splitView?: boolean
  /** Desktop: scales text, icons and spacing together (1 = 100%). */
  uiScale?: number
  /** Order of day, month and year in short dates; auto follows the language. */
  dateFormat?: DateOrder
  igdbClientId?: string
  igdbClientSecret?: string
  comicvineApiKey?: string
  /** Metron account: weekly comic releases, series and story arcs. */
  /** ListenBrainz username for the play sync (its statistics are public). */
  listenBrainzUser?: string
  /** Google Books key: optional, avoids Google's shared anonymous quota. */
  googleBooksApiKey?: string
  /** Hardcover personal token (read-only scopes are enough). */
  hardcoverToken?: string
  /** BoardGameGeek application token (each user registers their own). */
  bggToken?: string
  /** AcoustID application key: recognises albums in a music folder by sound. */
  acoustidKey?: string
  /** Discogs account for record prices; the token is needed for marketplace data. */
  discogsUser?: string
  discogsToken?: string
  /** Ticketmaster Discovery key: upcoming concerts of your artists. */
  ticketmasterApiKey?: string
  /** Two-letter country the concerts are looked up in; empty for all. */
  concertCountry?: string
  metronUser?: string
  metronPassword?: string
  /** Comic events and story arcs to read in order, with what's read. */
  readingOrders?: ReadingOrder[]
  // Last.fm API key + scrobbler username; both required for the importer.
  lastFmApiKey?: string
  lastFmUsername?: string
  setlistFmApiKey?: string
  // AniDB HTTP API requires a registered client name; empty disables the fetcher.
  anidbClient?: string
  // Applied to every outbound fetch: `http://user:pass@host:port`.
  httpProxy?: string
  // Empty target disables auto-backup even when interval is set.
  // `lastAt` is unix ms of the most recent successful snapshot.
  autoBackupInterval?: 'off' | 'daily' | 'weekly'
  // The getting started card on Home: on its own (until the first steps
  // are done), always, or never.
  gettingStarted?: 'auto' | 'shown' | 'hidden'
  autoBackupTarget?: string
  autoBackupLastAt?: number
  // Child tag → parent tag. Missing keys are top-level; cycles are
  // ignored by the expand helper.
  tagTree?: Record<string, string>
  franchiseSections?: Record<string, FranchiseSection[]>
  franchiseViewMode?: Record<string, 'year' | 'sections' | 'graph'>
  franchiseGraphs?: Record<string, FranchiseGraph>
  // Empty array [] means the user explicitly cleared the Home layout;
  // missing means "use the default set of widgets".
  homeWidgets?: { id: string; size: 'small' | 'medium' | 'large'; categories?: string[] }[]
  sidebarCollapsed?: boolean
  arcadeEnabled?: boolean
  gachaEnabled?: boolean
  // Plugins whose slug the user has unlocked via the Home keyboard listener.
  unlockedPlugins?: string[]
  // Subset of unlockedPlugins hidden from the sidebar — reversible from Settings.
  hiddenPlugins?: string[]
  pluginCardFields?: Record<string, Record<string, boolean>>
  // Add-panel prefill defaults per category, keyed by CategoryId.
  itemTemplates?: Partial<Record<string, ItemTemplate>>
  // When on, rating an item (or setting finishedAt) auto-transitions
  // its status to completed if it was still backlog / in-progress.
  autoStatusOnRate?: boolean
  autoFinishedAtOnComplete?: boolean
  // Key = action id from KEYBOARD_ACTIONS; empty string disables the action.
  shortcutOverrides?: Record<string, string>
  libraryCustomFields?: Record<string, LibraryCustomFieldDef[]>
  // Editor fields hidden per library (labels, see app/libraryFields.ts).
  hiddenFields?: Partial<Record<string, string[]>>
  // Auto-updated on each successful export so the next picker opens
  // where the previous one left off.
  lastExportFolder?: string
}

// Optional so a template only carries the slots the user actually
// filled in — an empty template doesn't force anything onto new items.
export interface ItemTemplate {
  gameStatus?: GameStatus
  watchStatus?: AnimeStatus
  seriesStatus?: SeriesStatus
  mangaStatus?: MangaStatus
  bookStatus?: BookStatus
  visualNovelStatus?: VisualNovelStatus
  consumed?: boolean
  ownership?: Ownership | ''
  gameSource?: GameSource | ''
  tags?: string[]
  platforms?: Platform[]
}

export const DEFAULT_SETTINGS: Settings = { defaultLayout: 'grid', confirmDelete: true, theme: 'dark', accent: 'default', density: 'comfortable', motion: 'auto', startupCategory: 'last', gameFields: DEFAULT_GAME_FIELDS, musicFields: DEFAULT_MUSIC_FIELDS, mangaFields: DEFAULT_MANGA_FIELDS, movieFields: DEFAULT_MOVIE_FIELDS, animeFields: DEFAULT_ANIME_FIELDS, seriesFields: DEFAULT_SERIES_FIELDS, bookFields: DEFAULT_BOOK_FIELDS, vnFields: DEFAULT_VN_FIELDS, collectionFields: DEFAULT_COLLECTION_FIELDS, rememberCategorySort: true, categorySortModes: {}, cardZoom: 'md', autoStatusOnRate: true, autoFinishedAtOnComplete: true }
