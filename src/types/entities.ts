import type { CategoryId } from './items'
import type { CollectibleFields } from './collectibles'

export type Platform = string
export type Ownership = 'owned' | 'shared' | 'subscription' | 'unlicensed'
export type GameStatus = 'backlog' | 'playing' | 'played' | 'completed' | 'dropped'
export type GameSource = 'original' | 'remake' | 'remaster' | 'reimagined' | 'reboot' | 'port' | 'sequel' | 'spinoff' | 'standalone' | 'expanded' | 'collection' | 'other'
export type GameField = 'title' | 'status' | 'playTime' | 'rating' | 'tags' | 'deckCompat'

export type MusicType = 'single' | 'ep' | 'album' | 'ost' | 'live' | 'recopilation'
export type MusicSource = 'original' | 'compilation' | 'soundtrack' | 'remaster' | 'deluxe' | 'reissue' | 'other'
export type MusicField = 'title' | 'artist' | 'releaseYear' | 'type' | 'rating' | 'tags'
export type VinylCondition = 'mint' | 'near_mint' | 'very_good_plus' | 'very_good' | 'good_plus' | 'good' | 'fair' | 'poor'

export interface PlaylistTrackRef {
  itemId: string
  trackId: string
}
export interface Playlist {
  id: string
  name: string
  description?: string
  cover?: string
  tracks: PlaylistTrackRef[]
  createdAt: number
}

export interface FranchiseSection {
  id: string
  name: string
  itemIds: string[]
  notes?: Record<string, string>
}

export type FranchiseGraphNodeShape = 'rect' | 'rounded' | 'pill' | 'circle' | 'diamond' | 'text'
export interface FranchiseGraphNode {
  id: string
  itemId?: string
  text?: string
  shape?: FranchiseGraphNodeShape
  x: number
  y: number
  width?: number
  height?: number
  zIndex?: number
}

export type FranchiseGraphEdgeType = 'bezier' | 'straight' | 'step' | 'smoothstep'
export type FranchiseGraphEdgeMarker = 'arrow' | 'arrow-closed' | 'none'
export interface FranchiseGraphEdge {
  id: string
  from: string
  to: string
  fromHandle?: string
  toHandle?: string
  label?: string
  color?: string
  edgeType?: FranchiseGraphEdgeType
  marker?: FranchiseGraphEdgeMarker
}
export interface FranchiseGraph {
  nodes: FranchiseGraphNode[]
  edges: FranchiseGraphEdge[]
}

export interface ConcertEntry {
  id: string
  date: string
  venue: string
  city?: string
  setlist?: string
  setlistUrl?: string
  notes?: string
}

export type MangaStatus = 'plan_to_read' | 'reading' | 'completed' | 'paused' | 'dropped'
export type PublicationStatus = 'publishing' | 'finished' | 'hiatus' | 'cancelled' | 'not_yet_released'
export type NovelFormat = 'light_novel' | 'web_novel'
export type MangaSource = 'original' | 'light_novel' | 'novel' | 'game' | 'visual_novel' | 'anime' | 'other'
export type MangaField = 'title' | 'authors' | 'status' | 'chapters' | 'rating' | 'tags'

export type AnimeStatus = 'plan_to_watch' | 'watching' | 'completed' | 'paused' | 'dropped'
export type AiringStatus = 'airing' | 'finished' | 'not_yet_aired' | 'cancelled'
export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'
export type AnimeFormat = 'tv' | 'movie' | 'ova' | 'ona' | 'special' | 'music'
export type AnimeSeason = 'winter' | 'spring' | 'summer' | 'fall'
export type Demographic = 'shonen' | 'shojo' | 'seinen' | 'josei'
export type AnimeSource = 'manga' | 'light_novel' | 'web_novel' | 'novel' | 'original' | 'game' | 'visual_novel' | 'other'
export type AnimeField = 'title' | 'status' | 'episodes' | 'rating' | 'tags'

export type SeriesStatus = 'plan_to_watch' | 'watching' | 'completed' | 'paused' | 'dropped'
export type SeriesFormat = 'ongoing' | 'ended' | 'miniseries' | 'limited' | 'anthology' | 'other'
export type SeriesField = 'title' | 'status' | 'episodes' | 'rating' | 'tags'

export type MovieSource = 'original' | 'book' | 'comic' | 'game' | 'true_story' | 'remake' | 'sequel' | 'other'
export type MovieField = 'title' | 'status' | 'year' | 'rating' | 'tags'
export type WatchLocation = 'cinema' | 'streaming' | 'physical' | 'tv' | 'other'

export type BookStatus = 'plan_to_read' | 'reading' | 'completed' | 'paused' | 'dropped'
export type BookFormat = 'paperback' | 'hardcover' | 'ebook' | 'audiobook' | 'other'
export type BookSource = 'original' | 'translation' | 'adaptation' | 'other'
export type BookField = 'title' | 'authors' | 'status' | 'pages' | 'rating' | 'tags'

export type VisualNovelStatus = 'plan_to_play' | 'playing' | 'paused' | 'completed' | 'dropped'
export type VnLength = 'very_short' | 'short' | 'medium' | 'long' | 'very_long'
export type VnField = 'title' | 'status' | 'length' | 'year' | 'rating' | 'tags'
export type CollectionField = 'title' | 'status' | 'details' | 'rating' | 'tags'

export type VnCharacterRole = 'protagonist' | 'main' | 'side' | 'appears'
export interface VnCharacter {
  id: string
  name: string
  original?: string
  role: VnCharacterRole
  description?: string
  seiyuu?: string
  seiyuuNote?: string
  image?: string
  birthday?: string
  vndbId?: string
}

export type VnStaffRole = 'writer' | 'artist' | 'composer' | 'director' | 'translator' | 'other'
export interface VnStaffMember {
  id: string
  name: string
  original?: string
  role: VnStaffRole
  note?: string
}

export interface VnPublisher {
  id: string
  name: string
  original?: string
  lang: string
  role?: 'publisher' | 'developer' | 'both'
}

export interface VnTranslation {
  lang: string
  status: 'official' | 'fan' | 'machine'
  partial?: boolean
  upcoming?: boolean
  released?: string
  title?: string
  releaseId?: string
}

export interface VnEdition {
  id: string
  eid?: number
  lang?: string
  name: string
  official?: boolean
}

export interface VnCover {
  id: string
  path: string
  lang?: string
  releaseTitle?: string
  main?: boolean
  exhibited?: boolean
}

export type VnDevStatus = 'finished' | 'in_development' | 'cancelled'

export interface VnScreenshot {
  id: string
  filename: string
  path: string
  addedAt: string
  caption?: string
  nsfw?: boolean
}

export type AgeRating = 'e' | 'e10' | 't' | 'm' | 'ao' | 'rp'
export type RelationKind =
  | 'sequel' | 'prequel' | 'side_story' | 'spin_off' | 'alt_version' | 'adaptation'
  | 'standalone' | 'remake' | 'remaster' | 'reboot' | 'port'
  | 'dlc' | 'collection' | 'same_series' | 'same_universe' | 'crossover'
  | 'other'

export interface DlcEntry {
  id: string
  name: string
  status: GameStatus
  cover?: string
}

export interface BundleGame {
  id: string
  name: string
  cover?: string
  status: GameStatus
}

export interface ReadingSession {
  id: string
  date: string
  minutes: number
  pages?: number
  source?: 'manual' | 'koreader' | 'kobo'
  total?: boolean
}

export interface Highlight {
  id: string
  text: string
  note?: string
  page?: string
  location?: string
  addedAt?: string
}

export type TrophyGrade = 'bronze' | 'silver' | 'gold' | 'platinum'

export interface Achievement {
  id: string
  name: string
  description?: string
  unlockedAt?: string
  icon?: string
  apiName?: string
  iconLocked?: string
  hidden?: boolean
  percent?: number
  group?: string
  grade?: TrophyGrade
  points?: number
  retroPoints?: number
  kind?: string
}

export interface AltCover {
  id: string
  path: string
  label?: string
}

export interface Screenshot {
  id: string
  filename: string
  path: string
  addedAt: string
  caption?: string
}

export interface ChapterNote {
  id: string
  chapter: string
  note: string
}

export interface SaveFile {
  id: string
  filename: string
  path: string
  size: number
  addedAt: string
  note?: string
}

export interface MangaVolume {
  id: string
  number: string
  cover: string
}

export interface RelatedItem {
  itemId: string
  relation: RelationKind
}

export type RewatchKind = 'rewatch' | 'started' | 'finished' | 'dropped' | 'note'

export interface RewatchEntry {
  id: string
  date: string
  kind?: RewatchKind
  rating?: number
  notes?: string
}

export interface Chapter {
  id: string
  number: string
  title?: string
  read?: boolean
  readDate?: string
  rating?: number
  notes?: string
  scanlator?: string
}

export type MediaOwnership = 'physical' | 'digital' | 'both' | 'neither'

export interface Episode {
  id: string
  number: string
  title?: string
  watched?: boolean
  watchedDate?: string
  rating?: number
  notes?: string
  filler?: boolean
  airdate?: string
  length?: string
}

export interface Season {
  id: string
  number: string
  title?: string
  year?: string
  totalEpisodes?: string
  episodes?: Episode[]
  watched?: boolean
  rating?: number
  notes?: string
  watchedDate?: string
}

export interface Track {
  id: string
  number: string
  name: string
  artist?: string
  duration: string
  favorite?: boolean
  rating?: number
  listened?: boolean
  lyrics?: string
  disc?: string
  credits?: string
}

export interface AlbumEdition {
  id: string
  name: string
  cover?: string
  releaseDate?: string
  tracks?: Track[]
}

export interface SingleCover {
  id: string
  name: string
  cover: string
  year?: string
}

export interface Unit {
  number: number
  watched: boolean
}

export type BandStatus = 'active' | 'disbanded' | 'hiatus' | 'unknown'

export interface MemberStint {
  id: string
  roles: string[]
  from?: string
  to?: string
  touring?: boolean
}

export type MemberStatus = 'current' | 'current-touring' | 'former' | 'former-touring'

export function getMemberStatus(m: { membership?: MemberStatus; former?: boolean }): MemberStatus {
  if (m.membership) return m.membership
  return m.former ? 'former' : 'current'
}

export function isFormerMember(m: { membership?: MemberStatus; former?: boolean }): boolean {
  const s = getMemberStatus(m)
  return s === 'former' || s === 'former-touring'
}

export function isTouringMember(m: { membership?: MemberStatus; former?: boolean }): boolean {
  const s = getMemberStatus(m)
  return s === 'current-touring' || s === 'former-touring'
}

export interface BandMember {
  id: string
  name: string
  roles: string[]
  membership?: MemberStatus
  former?: boolean
  joinedIn?: string
  leftIn?: string
  deceased?: boolean
  stints?: MemberStint[]
}

export interface MusicArtist {
  id: string
  name: string
  photo?: string
  bannerImage?: string
  createdAt: number
  origin?: string
  bandStatus?: BandStatus
  genres?: string[]
  activeFrom?: string
  activeTo?: string
  labels?: string[]
  members?: BandMember[]
  concerts?: ConcertEntry[]
}

export interface Collection {
  id: string
  name: string
  categoryId: string
  itemIds: string[]
  createdAt: number
  cover?: string
}

export interface AnyItem extends CollectibleFields {
  id: string
  categoryId: CategoryId
  title: string
  favorite?: boolean
  pinnedAt?: number
  anilistId?: number
  anilistCheckedAt?: number
  tmdbId?: number
  tmdbCheckedAt?: number
  tvmazeId?: number
  tvmazeCheckedAt?: number
  nextAiring?: { episode: number; airingAt: number; checkedAt: number; season?: number; dateOnly?: boolean }
  notifiedEpisode?: number
  mangaupdatesId?: number
  mangaupdatesCheckedAt?: number
  latestChapter?: { chapter: number; checkedAt: number; url?: string }
  imdbId?: string
  externalRatings?: { imdb?: string; rottenTomatoes?: string; metacritic?: string; checkedAt: number }
  cover?: string
  bannerImage?: string
  logoImage?: string
  description?: string
  notes?: string
  createdAt: number
  tags?: string[]
  rating?: number
  finishedAt?: string
  customStatus?: string
  autoFillPending?: boolean
  devs?: string[]
  publishers?: string[]
  achievementsUnlocked?: string
  achievementsTotal?: string
  releaseDate?: string
  platforms?: Platform[]
  ownership?: Ownership
  gameStatus?: GameStatus
  playTime?: string
  playthroughs?: Playthrough[]
  vnEndings?: VnEnding[]
  storeLinks?: StoreLink[]
  purchases?: Purchase[]
  deckCompat?: DeckCompat
  protonRating?: ProtonRating
  wishlist?: boolean
  priceWatch?: PriceWatch
  speedruns?: SpeedrunRecord[]
  physicalCopies?: PhysicalCopy[]
  physicalVolumes?: PhysicalVolumes
  licenses?: License[]
  metronId?: number
  viewings?: MovieViewing[]
  bookHighlights?: BookHighlight[]
  bookmarkChapter?: string
  bookmarkNote?: string
  listeningNote?: string
  hasDlc?: boolean
  dlcList?: DlcEntry[]
  altCovers?: AltCover[]
  hasAddons?: boolean
  addonsList?: DlcEntry[]
  isBundle?: boolean
  bundleContents?: BundleGame[]
  saveFiles?: SaveFile[]
  achievements?: Achievement[]
  screenshots?: Screenshot[]
  pcgwPage?: string
  exePath?: string
  releaseYear?: string
  duration?: string
  consumed?: boolean
  artist?: string
  genres?: string[]
  label?: string
  partOfAlbum?: string
  partOfAlbumId?: string
  authors?: string[]
  mangaArtists?: string[]
  pubStatus?: PublicationStatus
  mangaStatus?: MangaStatus
  chaptersRead?: string
  totalChapters?: string
  volumesRead?: string
  totalVolumes?: string
  startDate?: string
  volumeCovers?: MangaVolume[]
  studios?: string[]
  animeFormat?: AnimeFormat
  airingStatus?: AiringStatus
  airingDay?: Weekday
  watchStatus?: AnimeStatus
  episodesWatched?: string
  totalEpisodes?: string
  animeDescription?: string
  season?: AnimeSeason
  seasonYear?: string
  demographic?: Demographic
  alternativeTitles?: string[]
  animeSource?: AnimeSource
  episodeDuration?: string
  airedFrom?: string
  airedTo?: string
  ageRating?: AgeRating
  favoriteEpisode?: string
  favoriteEpisodeNote?: string
  droppedAtEpisode?: string
  droppedReason?: string
  hasEpisodes?: boolean
  episodes?: Episode[]
  animeReview?: string
  rewatches?: RewatchEntry[]
  relatedItems?: RelatedItem[]
  recommendedItems?: string[]
  seriesStatus?: SeriesStatus
  seriesFormat?: SeriesFormat
  seriesDescription?: string
  showrunners?: string[]
  writers?: string[]
  network?: string
  country?: string
  language?: string
  contentRating?: string
  hasSeasons?: boolean
  seasons?: Season[]
  seriesReview?: string
  musicSource?: MusicSource
  producers?: string[]
  musicReview?: string
  singleCovers?: SingleCover[]
  editions?: AlbumEdition[]
  vinylCondition?: VinylCondition
  discogsId?: number
  discogsPrice?: { value?: number; currency?: string; forSale: number; checkedAt: string }
  concerts?: ConcertEntry[]
  discCount?: string
  mangaSource?: MangaSource
  novelFormat?: NovelFormat
  magazine?: string
  mangaReview?: string
  hasChapters?: boolean
  chapters?: Chapter[]
  mediaOwnership?: MediaOwnership
  mangadexId?: string
  movieSource?: MovieSource
  movieReview?: string
  productionCompanies?: string[]
  distributors?: string[]
  gameSource?: GameSource
  originalWorkId?: string
  gameReview?: string
  mangaDescription?: string
  directors?: string[]
  cast?: string[]
  franchise?: string
  basedOnItemId?: string
  watchedWhere?: WatchLocation
  bannerImage2?: string
  movieDescription?: string
  hasSpoilers?: boolean
  timesWatched?: string
  hasTracks?: boolean
  tracks?: Track[]
  musicType?: MusicType
  unitCount?: string
  startYear?: string
  endYear?: string
  units?: Unit[]
  bookStatus?: BookStatus
  bookFormat?: BookFormat
  bookSource?: BookSource
  publisher?: string
  saga?: string
  sagaIndex?: string
  pagesRead?: string
  totalPages?: string
  isbn?: string
  translator?: string
  bookReview?: string
  highlights?: Highlight[]
  readingSessions?: ReadingSession[]
  chapterNotes?: ChapterNote[]
  visualNovelStatus?: VisualNovelStatus
  vnLength?: VnLength
  vnLengthHours?: string
  vnEngine?: string
  vnOriginalLanguage?: string
  vnLanguages?: string[]
  vnAliases?: string[]
  vnCharacters?: VnCharacter[]
  vnStaff?: VnStaffMember[]
  vnScreenshots?: VnScreenshot[]
  vnCovers?: VnCover[]
  vnEditions?: VnEdition[]
  vnPublishers?: VnPublisher[]
  vnCommunityRating?: string
  vnDevStatus?: VnDevStatus
  vnDescription?: string
  vnTranslations?: VnTranslation[]
  vnTranslationsCheckedAt?: string
  vnReview?: string
  vndbId?: string
  nsfw?: boolean
  customFields?: CustomField[]
  libraryCustomFieldValues?: Record<string, string | number | boolean | null>
}

export interface CustomField {
  id: string
  key: string
  value: string
}

export type StoreSlug =
  | 'steam' | 'gog' | 'epic' | 'itch' | 'humble' | 'ubi' | 'ea'
  | 'battlenet' | 'rockstar' | 'nintendo' | 'playstation' | 'xbox'
  | 'official' | 'other'
export interface StoreLink {
  id: string
  store: StoreSlug
  url: string
  note?: string
}

export interface Purchase {
  id: string
  date?: string
  price?: string
  currency?: string
  storeLabel?: string
  discount?: string
  note?: string
  createdAt: number
}

export interface License {
  lang: 'en' | 'es'
  publisher: string
  countries?: string[]
}

export interface PhysicalVolumes {
  owned: number[]
  publisher?: string
  price?: string
}

export type CopyRegion = 'ntsc-u' | 'pal' | 'ntsc-j' | 'ntsc-c' | 'asia' | 'region-free' | 'other'
export type CopyFormat = 'disc' | 'cartridge' | 'card' | 'floppy' | 'other'
export type CopyCompleteness = 'sealed' | 'cib' | 'no-manual' | 'loose' | 'box-only'
export type CopyCondition = 'mint' | 'very-good' | 'good' | 'fair' | 'poor'
export interface PhysicalCopy {
  id: string
  platform?: string
  region?: CopyRegion
  format?: CopyFormat
  completeness?: CopyCompleteness
  condition?: CopyCondition
  note?: string
}

export interface SpeedrunRecord {
  id: string
  category: string
  seconds: number
  place?: number
  date?: string
  url?: string
}

export interface PriceWatch {
  price: number
  regular?: number
  cut?: number
  lowest?: number
  shop?: string
  url?: string
  currency: string
  checkedAt: number
}

export type DeckCompat = 'verified' | 'playable' | 'unsupported' | 'unknown'
export type ProtonRating = 'platinum' | 'gold' | 'silver' | 'bronze' | 'borked'

export type MovieFormat = 'theater' | 'streaming' | 'bluray' | 'dvd' | 'download' | 'other'
export type ScreenFormat = 'standard' | 'imax' | '3d' | 'imax-3d' | 'dolby' | '4dx' | 'screenx' | '70mm' | 'other'

export interface MovieViewing {
  id: string
  date?: string
  format?: MovieFormat
  location?: string
  screen?: ScreenFormat
  seat?: string
  price?: string
  companions?: string
  note?: string
  createdAt: number
}

export interface BookHighlight {
  id: string
  page?: string
  text: string
  note?: string
  capturedAt?: string
  createdAt: number
}

export interface VnEnding {
  id: string
  name: string
  seen: boolean
  route?: string
  kind?: string
  note?: string
  seenAt?: string
  createdAt: number
}

export interface Playthrough {
  id: string
  startedAt?: string
  finishedAt?: string
  hours?: string
  character?: string
  difficulty?: string
  platform?: Platform
  coop?: string
  note?: string
  achievementsHit?: string[]
  createdAt: number
}
