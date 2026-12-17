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
  contrast?: 'auto' | 'more'
  gamepad?: boolean
  discordPresence?: 'off' | 'playing' | 'all'
  discordAppId?: string
  startupCategory: StartupCategoryMode
  startupTarget?: string
  lastCategory?: string
  welcomeShown?: boolean
  enabledCategories?: string[]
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
  categorySortModes?: Record<string, string>
  rememberCategorySort?: boolean
  libraryDefaults?: Record<string, LibraryDefaults>
  customStatuses?: CustomStatusMap
  syncServer?: { enabled: boolean; code: string }
  syncRemote?: { address: string; code: string; name?: string; lastSyncAt?: number }
  cardZoom?: 'sm' | 'md' | 'lg' | 'xl'
  cardSize?: number
  sgdbApiKey?: string
  steamApiKey?: string
  steamProfile?: string
  raUsername?: string
  raApiKey?: string
  psnNpsso?: string
  speedrunUser?: string
  xboxApiKey?: string
  achievementAutoSync?: boolean
  steamScreenshotsAuto?: boolean
  tmdbApiKey?: string
  omdbApiKey?: string
  itadApiKey?: string
  priceCountry?: string
  notifyPriceDrops?: boolean
  mediaServer?: MediaServerConnection
  readingServer?: ReadingServerConnection
  notifyNewEpisodes?: boolean
  autoFillOnAdd?: boolean
  trayIcon?: boolean
  quickAddShortcut?: string
  hideSpoilers?: boolean
  blurAdultCovers?: boolean
  pinLock?: PinLock
  pinLockAfter?: number
  weekStart?: WeekStart
  customCss?: string
  customCssEnabled?: boolean
  accentColor?: string
  splitView?: boolean
  uiScale?: number
  dateFormat?: DateOrder
  igdbClientId?: string
  igdbClientSecret?: string
  comicvineApiKey?: string
  listenBrainzUser?: string
  googleBooksApiKey?: string
  hardcoverToken?: string
  bggToken?: string
  acoustidKey?: string
  discogsUser?: string
  discogsToken?: string
  ticketmasterApiKey?: string
  concertCountry?: string
  metronUser?: string
  metronPassword?: string
  readingOrders?: ReadingOrder[]
  lastFmApiKey?: string
  lastFmUsername?: string
  setlistFmApiKey?: string
  anidbClient?: string
  httpProxy?: string
  autoBackupInterval?: 'off' | 'daily' | 'weekly'
  gettingStarted?: 'auto' | 'shown' | 'hidden'
  autoBackupTarget?: string
  autoBackupLastAt?: number
  tagTree?: Record<string, string>
  franchiseSections?: Record<string, FranchiseSection[]>
  franchiseViewMode?: Record<string, 'year' | 'sections' | 'graph'>
  franchiseGraphs?: Record<string, FranchiseGraph>
  homeWidgets?: { id: string; size: 'small' | 'medium' | 'large'; categories?: string[] }[]
  sidebarCollapsed?: boolean
  arcadeEnabled?: boolean
  gachaEnabled?: boolean
  itemTemplates?: Partial<Record<string, ItemTemplate>>
  autoStatusOnRate?: boolean
  autoFinishedAtOnComplete?: boolean
  shortcutOverrides?: Record<string, string>
  libraryCustomFields?: Record<string, LibraryCustomFieldDef[]>
  hiddenFields?: Partial<Record<string, string[]>>
  lastExportFolder?: string
}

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
