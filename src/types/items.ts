export type { AnyItem as Item } from './entities'

import type {
  PhysicalVolumes, License,
  Ownership, GameStatus, GameSource,
  MusicType, MusicSource, Track, VinylCondition,
  MangaStatus, PublicationStatus, MangaSource, NovelFormat, MangaVolume, Chapter, MediaOwnership,
  AnimeStatus, AnimeSource, AnimeFormat, AnimeSeason, AiringStatus, Demographic, Episode, Weekday,
  SeriesStatus, SeriesFormat, Season,
  MovieSource, WatchLocation,
  BookStatus, BookFormat, BookSource,
  VisualNovelStatus, VnLength, VnCharacter, VnStaffMember, VnScreenshot,
  VnCover, VnEdition, VnTranslation, VnEnding, VnPublisher, VnDevStatus,
  AgeRating, RelatedItem, RewatchEntry, AltCover,
  SingleCover, AlbumEdition, ConcertEntry, Unit,
  CustomField, SaveFile, Achievement, Screenshot, ChapterNote, Highlight, ReadingSession,
  DlcEntry, BundleGame,
  Platform,
} from './entities'
import type { CollectibleFields } from './collectibles'

export type GameCategoryId = 'videojuegos'
export type MusicCategoryId = 'musica'
export type MangaCategoryId = 'manga' | 'manhwa' | 'manhua' | 'comics_west' | 'light_novels'
export type AnimeCategoryId = 'anime' | 'donghua'
export type MovieCategoryId = 'peliculas'
export type SeriesCategoryId = 'series'
export type BookCategoryId = 'libros'
export type VnCategoryId = 'visual_novels'
export type CollectibleCategoryId = 'board_games' | 'figures' | 'tcg_cards'

export type CategoryId =
  | GameCategoryId
  | MusicCategoryId
  | MangaCategoryId
  | AnimeCategoryId
  | MovieCategoryId
  | SeriesCategoryId
  | BookCategoryId
  | VnCategoryId
  | CollectibleCategoryId

export interface BaseItem {
  id: string
  categoryId: CategoryId
  title: string
  createdAt: number
  favorite?: boolean
  pinnedAt?: number
  cover?: string
  bannerImage?: string
  logoImage?: string
  description?: string
  notes?: string
  tags?: string[]
  rating?: number
  finishedAt?: string
  customStatus?: string
  autoFillPending?: boolean
  releaseDate?: string
  releaseYear?: string
  alternativeTitles?: string[]
  genres?: string[]
  franchise?: string
  ageRating?: AgeRating
  hasSpoilers?: boolean
  basedOnItemId?: string
  startDate?: string
  rewatches?: RewatchEntry[]
  relatedItems?: RelatedItem[]
  recommendedItems?: string[]
  customFields?: CustomField[]
}

export interface GameFields {
  gameStatus?: GameStatus
  gameSource?: GameSource
  gameReview?: string
  playTime?: string
  duration?: string
  ownership?: Ownership
  platforms?: Platform[]
  devs?: string[]
  publishers?: string[]
  achievementsUnlocked?: string
  achievementsTotal?: string
  achievements?: Achievement[]
  saveFiles?: SaveFile[]
  screenshots?: Screenshot[]
  hasDlc?: boolean
  dlcList?: DlcEntry[]
  hasAddons?: boolean
  addonsList?: DlcEntry[]
  isBundle?: boolean
  bundleContents?: BundleGame[]
  altCovers?: AltCover[]
  editions?: AlbumEdition[]
  pcgwPage?: string
  exePath?: string
  originalWorkId?: string
  playthroughs?: import('./entities').Playthrough[]
  storeLinks?: import('./entities').StoreLink[]
  purchases?: import('./entities').Purchase[]
  deckCompat?: import('./entities').DeckCompat
  protonRating?: import('./entities').ProtonRating
  wishlist?: boolean
  priceWatch?: import('./entities').PriceWatch
  speedruns?: import('./entities').SpeedrunRecord[]
  physicalCopies?: import('./entities').PhysicalCopy[]
}

export interface MusicFields {
  musicType?: MusicType
  musicSource?: MusicSource
  musicReview?: string
  artist?: string
  label?: string
  producers?: string[]
  consumed?: boolean
  partOfAlbum?: string
  partOfAlbumId?: string
  hasTracks?: boolean
  tracks?: Track[]
  singleCovers?: SingleCover[]
  editions?: AlbumEdition[]
  vinylCondition?: VinylCondition
  discogsId?: number
  discogsPrice?: { value?: number; currency?: string; forSale: number; checkedAt: string }
  concerts?: ConcertEntry[]
  discCount?: string
  mediaOwnership?: MediaOwnership
}

export interface MangaFields {
  mangaStatus?: MangaStatus
  mangaSource?: MangaSource
  novelFormat?: NovelFormat
  pubStatus?: PublicationStatus
  authors?: string[]
  mangaArtists?: string[]
  chaptersRead?: string
  totalChapters?: string
  volumesRead?: string
  totalVolumes?: string
  volumeCovers?: MangaVolume[]
  magazine?: string
  hasChapters?: boolean
  chapters?: Chapter[]
  mediaOwnership?: MediaOwnership
  mangadexId?: string
  mangaupdatesId?: number
  mangaupdatesCheckedAt?: number
  latestChapter?: { chapter: number; checkedAt: number; url?: string }
  mangaDescription?: string
  mangaReview?: string
  publisher?: string
  physicalVolumes?: PhysicalVolumes
  licenses?: License[]
  metronId?: number
}

export interface AnimeFields {
  watchStatus?: AnimeStatus
  animeSource?: AnimeSource
  animeFormat?: AnimeFormat
  airingStatus?: AiringStatus
  airingDay?: Weekday
  episodesWatched?: string
  totalEpisodes?: string
  season?: AnimeSeason
  seasonYear?: string
  demographic?: Demographic
  studios?: string[]
  episodeDuration?: string
  airedFrom?: string
  airedTo?: string
  favoriteEpisode?: string
  favoriteEpisodeNote?: string
  droppedAtEpisode?: string
  droppedReason?: string
  hasEpisodes?: boolean
  episodes?: Episode[]
  animeReview?: string
  animeDescription?: string
}

export interface ExternalRatings { imdb?: string; rottenTomatoes?: string; metacritic?: string; checkedAt: number }

export interface MovieFields {
  movieSource?: MovieSource
  viewings?: import('./entities').MovieViewing[]
  movieReview?: string
  movieDescription?: string
  consumed?: boolean
  duration?: string
  timesWatched?: string
  directors?: string[]
  cast?: string[]
  writers?: string[]
  productionCompanies?: string[]
  distributors?: string[]
  watchedWhere?: WatchLocation
  bannerImage2?: string
  contentRating?: string
  imdbId?: string
  externalRatings?: ExternalRatings
}

export interface SeriesFields {
  seriesStatus?: SeriesStatus
  seriesFormat?: SeriesFormat
  seriesDescription?: string
  seriesReview?: string
  showrunners?: string[]
  writers?: string[]
  directors?: string[]
  cast?: string[]
  network?: string
  country?: string
  language?: string
  contentRating?: string
  hasSeasons?: boolean
  seasons?: Season[]
  episodesWatched?: string
  totalEpisodes?: string
  unitCount?: string
  startYear?: string
  endYear?: string
  units?: Unit[]
  bannerImage2?: string
  imdbId?: string
  externalRatings?: ExternalRatings
}

export interface BookFields {
  bookStatus?: BookStatus
  bookFormat?: BookFormat
  bookSource?: BookSource
  bookReview?: string
  publisher?: string
  saga?: string
  sagaIndex?: string
  translator?: string
  pagesRead?: string
  totalPages?: string
  isbn?: string
  authors?: string[]
  pubStatus?: PublicationStatus
  chapterNotes?: ChapterNote[]
  highlights?: Highlight[]
  readingSessions?: ReadingSession[]
}

export interface VnFields {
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
  vnEndings?: VnEnding[]
  vnReview?: string
  vndbId?: string
  nsfw?: boolean
  devs?: string[]
  publishers?: string[]
  platforms?: Platform[]
  playTime?: string
}

export type GameItem   = BaseItem & GameFields   & { categoryId: GameCategoryId }
export type MusicItem  = BaseItem & MusicFields  & { categoryId: MusicCategoryId }
export type MangaItem  = BaseItem & MangaFields  & { categoryId: MangaCategoryId }
export type AnimeItem  = BaseItem & AnimeFields  & { categoryId: AnimeCategoryId }
export type MovieItem  = BaseItem & MovieFields  & { categoryId: MovieCategoryId }
export type SeriesItem = BaseItem & SeriesFields & { categoryId: SeriesCategoryId }
export type BookItem   = BaseItem & BookFields   & { categoryId: BookCategoryId }
export type VnItem     = BaseItem & VnFields     & { categoryId: VnCategoryId }
export type CollectibleItem = BaseItem & CollectibleFields & { categoryId: CollectibleCategoryId; publishers?: string[] }

export type TypedItem =
  | GameItem
  | MusicItem
  | MangaItem
  | AnimeItem
  | MovieItem
  | SeriesItem
  | BookItem
  | VnItem
  | CollectibleItem

export function isGameItem(item: { categoryId: string }): item is GameItem {
  return item.categoryId === 'videojuegos'
}

export function isMusicItem(item: { categoryId: string }): item is MusicItem {
  return item.categoryId === 'musica'
}

export function isMangaItem(item: { categoryId: string }): item is MangaItem {
  return item.categoryId === 'manga'
    || item.categoryId === 'manhwa'
    || item.categoryId === 'manhua'
    || item.categoryId === 'comics_west' || item.categoryId === 'light_novels'
}

export function isAnimeItem(item: { categoryId: string }): item is AnimeItem {
  return item.categoryId === 'anime' || item.categoryId === 'donghua'
}

export function isMovieItem(item: { categoryId: string }): item is MovieItem {
  return item.categoryId === 'peliculas'
}

export function isSeriesItem(item: { categoryId: string }): item is SeriesItem {
  return item.categoryId === 'series'
}

export function isBookItem(item: { categoryId: string }): item is BookItem {
  return item.categoryId === 'libros'
}

export function isVnItem(item: { categoryId: string }): item is VnItem {
  return item.categoryId === 'visual_novels'
}

const COLLECTIBLE_IDS: readonly string[] = ['board_games', 'figures', 'tcg_cards'] satisfies readonly CollectibleCategoryId[]

export function isCollectibleCategory(id: string): id is CollectibleCategoryId {
  return COLLECTIBLE_IDS.includes(id)
}

export function isCollectibleItem(item: { categoryId: string }): item is CollectibleItem {
  return isCollectibleCategory(item.categoryId)
}

export function assertNeverCategory(x: never): never {
  throw new Error(`unhandled categoryId variant: ${JSON.stringify(x)}`)
}
