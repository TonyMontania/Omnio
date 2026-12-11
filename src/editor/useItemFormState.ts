import { useState } from 'react'
import type {
  Achievement, AgeRating, AiringStatus, AlbumEdition, AltCover, AnimeFormat, AnimeSeason, AnimeSource,
  AnimeStatus, BookFormat, BookHighlight, BookSource, BookStatus, BundleGame, Chapter,
  ChapterNote, ReadingSession, CustomField, DeckCompat, PriceWatch, SpeedrunRecord, PhysicalCopy, PhysicalVolumes, License, Demographic, DlcEntry, Episode, GameSource,
  GameStatus, MangaSource, NovelFormat, MangaStatus, MangaVolume, MediaOwnership, MovieSource,
  MovieViewing, MusicSource, MusicType, Ownership, Platform, Playthrough, ProtonRating,
  PublicationStatus, Purchase, RelatedItem, RewatchEntry, SaveFile, Screenshot, Season,
  SeriesFormat, SeriesStatus, SingleCover, StoreLink, Track, Unit, VinylCondition,
  VisualNovelStatus, VnCharacter, VnCover, VnDevStatus, VnEdition, VnEnding, VnLength,
  VnPublisher, VnScreenshot, VnStaffMember, WatchLocation, Weekday
} from '../types'
import type { CollectibleFields } from '../types/collectibles'

// Every field of the item editor, one state per field. App reads them by
// name (`const { title, setTitle, ... } = useItemFormState()`), and the
// editor actions in formActions.ts fill and clear them.
export function useItemFormState() {
  const [title, setTitle] = useState('')
  const [cover, setCover] = useState('')
  const [notes, setNotes] = useState('')
  // Keyed by field id so renaming a custom field doesn't strand its value.
  const [libraryCustomValues, setLibraryCustomValues] = useState<Record<string, string | number | boolean | null>>({})
  const [tags, setTags] = useState<string[]>([])
  const [rating, setRating] = useState(0)
  const [finishedAt, setFinishedAt] = useState('')
  const [customStatus, setCustomStatus] = useState('')
  // Auto-tag suggestions from the last fetch; click accepts, ✕ dismisses.
  const [suggestedTags, setSuggestedTags] = useState<string[]>([])
  const [devs, setDevs] = useState<string[]>([])
  const [publishers, setPublishers] = useState<string[]>([])
  const [achievementsUnlocked, setAchievementsUnlocked] = useState('')
  const [achievementsTotal, setAchievementsTotal] = useState('')
  const [releaseDate, setReleaseDate] = useState('')
  const [bannerImage, setBannerImage] = useState('')
  const [logoImage, setLogoImage] = useState('')
  const [description, setDescription] = useState('')
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [ownership, setOwnership] = useState<Ownership | ''>('')
  const [gameStatus, setGameStatus] = useState<GameStatus>('backlog')
  const [playTime, setPlayTime] = useState('')
  const [playthroughs, setPlaythroughs] = useState<Playthrough[]>([])
  const [vnEndings, setVnEndings] = useState<VnEnding[]>([])
  const [storeLinks, setStoreLinks] = useState<StoreLink[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [deckCompat, setDeckCompat] = useState<DeckCompat | undefined>(undefined)
  const [protonRating, setProtonRating] = useState<ProtonRating | undefined>(undefined)
  const [wishlist, setWishlist] = useState(false)
  const [priceWatch, setPriceWatch] = useState<PriceWatch | undefined>(undefined)
  const [speedruns, setSpeedruns] = useState<SpeedrunRecord[]>([])
  const [physicalCopies, setPhysicalCopies] = useState<PhysicalCopy[]>([])
  const [physicalVolumes, setPhysicalVolumes] = useState<PhysicalVolumes | undefined>(undefined)
  const [licenses, setLicenses] = useState<License[]>([])
  const [viewings, setViewings] = useState<MovieViewing[]>([])
  const [bookHighlights, setBookHighlights] = useState<BookHighlight[]>([])
  const [bookmarkChapter, setBookmarkChapter] = useState('')
  const [bookmarkNote, setBookmarkNote] = useState('')
  const [listeningNote, setListeningNote] = useState('')
  const [hasDlc, setHasDlc] = useState(false)
  const [dlcList, setDlcList] = useState<DlcEntry[]>([])
  const [hasAddons, setHasAddons] = useState(false)
  const [addonsList, setAddonsList] = useState<DlcEntry[]>([])
  const [isBundle, setIsBundle] = useState(false)
  const [bundleContents, setBundleContents] = useState<BundleGame[]>([])
  const [saveFiles, setSaveFiles] = useState<SaveFile[]>([])
  const [achievementsList, setAchievementsList] = useState<Achievement[]>([])
  const [screenshots, setScreenshots] = useState<Screenshot[]>([])
  const [chapterNotes, setChapterNotes] = useState<ChapterNote[]>([])
  const [readingSessions, setReadingSessions] = useState<ReadingSession[]>([])
  const [pcgwPage, setPcgwPage] = useState<string | undefined>(undefined)
  const [exePath, setExePath] = useState('')
  const [releaseYear, setReleaseYear] = useState('')
  const [duration, setDuration] = useState('')
  const [consumed, setConsumed] = useState(false)
  const [artist, setArtist] = useState('')
  const [musicType, setMusicType] = useState<MusicType | ''>('')
  const [genres, setGenres] = useState<string[]>([])
  const [label, setLabel] = useState('')
  const [partOfAlbum, setPartOfAlbum] = useState('')
  const [partOfAlbumId, setPartOfAlbumId] = useState('')
  const [hasTracks, setHasTracks] = useState(false)
  const [tracks, setTracks] = useState<Track[]>([])
  const [singleCovers, setSingleCovers] = useState<SingleCover[]>([])
  const [editions, setEditions] = useState<AlbumEdition[]>([])
  const [altCovers, setAltCovers] = useState<AltCover[]>([])
  const [unitCount, setUnitCount] = useState('')
  const [mangaAuthors, setMangaAuthors] = useState<string[]>([])
  const [mangaArtists, setMangaArtists] = useState<string[]>([])
  const [volumeCovers, setVolumeCovers] = useState<MangaVolume[]>([])
  const [mangaDescription, setMangaDescription] = useState('')
  const [directors, setDirectors] = useState<string[]>([])
  const [cast, setCast] = useState<string[]>([])
  const [productionCompanies, setProductionCompanies] = useState<string[]>([])
  const [distributors, setDistributors] = useState<string[]>([])
  const [movieDescription, setMovieDescription] = useState('')
  const [studios, setStudios] = useState<string[]>([])
  const [animeFormat, setAnimeFormat] = useState<AnimeFormat | ''>('')
  const [airingStatus, setAiringStatus] = useState<AiringStatus | ''>('')
  const [airingDay, setAiringDay] = useState<Weekday | ''>('')
  const [watchStatus, setWatchStatus] = useState<AnimeStatus>('plan_to_watch')
  const [episodesWatched, setEpisodesWatched] = useState('')
  const [totalEpisodes, setTotalEpisodes] = useState('')
  const [animeDescription, setAnimeDescription] = useState('')
  const [season, setSeason] = useState<AnimeSeason | ''>('')
  const [seasonYear, setSeasonYear] = useState('')
  const [demographic, setDemographic] = useState<Demographic | ''>('')
  const [alternativeTitles, setAlternativeTitles] = useState<string[]>([])
  const [animeSource, setAnimeSource] = useState<AnimeSource | ''>('')
  const [episodeDuration, setEpisodeDuration] = useState('')
  const [airedFrom, setAiredFrom] = useState('')
  const [airedTo, setAiredTo] = useState('')
  const [ageRating, setAgeRating] = useState<AgeRating | ''>('')
  const [favoriteEpisode, setFavoriteEpisode] = useState('')
  const [favoriteEpisodeNote, setFavoriteEpisodeNote] = useState('')
  const [droppedAtEpisode, setDroppedAtEpisode] = useState('')
  const [droppedReason, setDroppedReason] = useState('')
  const [hasEpisodes, setHasEpisodes] = useState(false)
  const [episodes, setEpisodes] = useState<Episode[]>([])
  const [animeReview, setAnimeReview] = useState('')
  const [rewatches, setRewatches] = useState<RewatchEntry[]>([])
  const [relatedItems, setRelatedItems] = useState<RelatedItem[]>([])
  const [recommendedItems, setRecommendedItems] = useState<string[]>([])
  const [customFields, setCustomFields] = useState<CustomField[]>([])
  const [seriesStatus, setSeriesStatus] = useState<SeriesStatus>('plan_to_watch')
  const [seriesFormat, setSeriesFormat] = useState<SeriesFormat | ''>('')
  const [seriesDescription, setSeriesDescription] = useState('')
  const [showrunners, setShowrunners] = useState<string[]>([])
  const [writers, setWriters] = useState<string[]>([])
  const [network, setNetwork] = useState('')
  const [country, setCountry] = useState('')
  const [language, setLanguage] = useState('')
  const [contentRating, setContentRating] = useState('')
  const [hasSeasons, setHasSeasons] = useState(false)
  const [seasons, setSeasons] = useState<Season[]>([])
  const [seriesReview, setSeriesReview] = useState('')
  const [musicSource, setMusicSource] = useState<MusicSource | ''>('')
  const [vinylCondition, setVinylCondition] = useState<VinylCondition | ''>('')
  const [producers, setProducers] = useState<string[]>([])
  const [musicReview, setMusicReview] = useState('')
  const [mangaSource, setMangaSource] = useState<MangaSource | ''>('')
  const [novelFormat, setNovelFormat] = useState<NovelFormat | ''>('')
  const [mediaOwnership, setMediaOwnership] = useState<MediaOwnership | ''>('')
  const [discCount, setDiscCount] = useState('')
  const [mangadexId, setMangadexId] = useState('')
  const [metronId, setMetronId] = useState('')
  const [magazine, setMagazine] = useState('')
  const [mangaReview, setMangaReview] = useState('')
  const [hasChapters, setHasChapters] = useState(false)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [bookStatus, setBookStatus] = useState<BookStatus>('plan_to_read')
  const [bookFormat, setBookFormat] = useState<BookFormat | ''>('')
  const [bookSource, setBookSource] = useState<BookSource | ''>('')
  const [pagesRead, setPagesRead] = useState('')
  const [totalPages, setTotalPages] = useState('')
  const [publisher, setPublisher] = useState('')
  const [saga, setSaga] = useState('')
  const [sagaIndex, setSagaIndex] = useState('')
  const [isbn, setIsbn] = useState('')
  const [translator, setTranslator] = useState('')
  const [bookReview, setBookReview] = useState('')
  const [visualNovelStatus, setVisualNovelStatus] = useState<VisualNovelStatus>('plan_to_play')
  const [vnLength, setVnLength] = useState<VnLength | ''>('')
  const [vnLengthHours, setVnLengthHours] = useState('')
  const [vnEngine, setVnEngine] = useState('')
  const [vnOriginalLanguage, setVnOriginalLanguage] = useState('')
  const [vnLanguages, setVnLanguages] = useState<string[]>([])
  const [vnAliases, setVnAliases] = useState<string[]>([])
  const [vnCharacters, setVnCharacters] = useState<VnCharacter[]>([])
  const [vnStaff, setVnStaff] = useState<VnStaffMember[]>([])
  const [vnScreenshots, setVnScreenshots] = useState<VnScreenshot[]>([])
  const [vnCovers, setVnCovers] = useState<VnCover[]>([])
  const [vnEditions, setVnEditions] = useState<VnEdition[]>([])
  const [vnPublishers, setVnPublishers] = useState<VnPublisher[]>([])
  const [vnCommunityRating, setVnCommunityRating] = useState('')
  const [vnDevStatus, setVnDevStatus] = useState<VnDevStatus | ''>('')
  const [vnDescription, setVnDescription] = useState('')
  const [vnReview, setVnReview] = useState('')
  const [vndbId, setVndbId] = useState('')
  const [nsfw, setNsfw] = useState(false)
  // Board games, figures and cards keep their fields in one object.
  const [collectible, setCollectible] = useState<CollectibleFields>({})
  const [movieSource, setMovieSource] = useState<MovieSource | ''>('')
  const [movieReview, setMovieReview] = useState('')
  const [gameSource, setGameSource] = useState<GameSource | ''>('')
  const [originalWorkId, setOriginalWorkId] = useState<string>('')
  const [gameReview, setGameReview] = useState('')
  const [franchise, setFranchise] = useState('')
  const [basedOnItemId, setBasedOnItemId] = useState('')
  const [watchedWhere, setWatchedWhere] = useState<WatchLocation | ''>('')
  const [movieBanner, setMovieBanner] = useState('')
  const [hasSpoilers, setHasSpoilers] = useState(false)
  const [timesWatched, setTimesWatched] = useState('')
  const [pubStatus, setPubStatus] = useState<PublicationStatus | ''>('')
  const [readingStatus, setReadingStatus] = useState<MangaStatus>('plan_to_read')
  const [chaptersRead, setChaptersRead] = useState('')
  const [totalChapters, setTotalChapters] = useState('')
  const [volumesRead, setVolumesRead] = useState('')
  const [totalVolumesM, setTotalVolumesM] = useState('')
  const [startDate, setStartDate] = useState('')
  const [startYear, setStartYear] = useState('')
  const [endYear, setEndYear] = useState('')
  const [units, setUnits] = useState<Unit[]>([])

  return {
    collectible, setCollectible,
    title, setTitle,
    cover, setCover,
    notes, setNotes,
    libraryCustomValues, setLibraryCustomValues,
    tags, setTags,
    rating, setRating,
    finishedAt, setFinishedAt,
    customStatus, setCustomStatus,
    suggestedTags, setSuggestedTags,
    devs, setDevs,
    publishers, setPublishers,
    achievementsUnlocked, setAchievementsUnlocked,
    achievementsTotal, setAchievementsTotal,
    releaseDate, setReleaseDate,
    bannerImage, setBannerImage,
    logoImage, setLogoImage,
    description, setDescription,
    platforms, setPlatforms,
    ownership, setOwnership,
    gameStatus, setGameStatus,
    playTime, setPlayTime,
    playthroughs, setPlaythroughs,
    vnEndings, setVnEndings,
    storeLinks, setStoreLinks,
    purchases, setPurchases,
    deckCompat, setDeckCompat,
    protonRating, setProtonRating,
    wishlist, setWishlist,
    priceWatch, setPriceWatch,
    speedruns, setSpeedruns,
    physicalCopies, setPhysicalCopies,
    physicalVolumes, setPhysicalVolumes,
    licenses, setLicenses,
    viewings, setViewings,
    bookHighlights, setBookHighlights,
    bookmarkChapter, setBookmarkChapter,
    bookmarkNote, setBookmarkNote,
    listeningNote, setListeningNote,
    hasDlc, setHasDlc,
    dlcList, setDlcList,
    hasAddons, setHasAddons,
    addonsList, setAddonsList,
    isBundle, setIsBundle,
    bundleContents, setBundleContents,
    saveFiles, setSaveFiles,
    achievementsList, setAchievementsList,
    screenshots, setScreenshots,
    chapterNotes, setChapterNotes,
    readingSessions, setReadingSessions,
    pcgwPage, setPcgwPage,
    exePath, setExePath,
    releaseYear, setReleaseYear,
    duration, setDuration,
    consumed, setConsumed,
    artist, setArtist,
    musicType, setMusicType,
    genres, setGenres,
    label, setLabel,
    partOfAlbum, setPartOfAlbum,
    partOfAlbumId, setPartOfAlbumId,
    hasTracks, setHasTracks,
    tracks, setTracks,
    singleCovers, setSingleCovers,
    editions, setEditions,
    altCovers, setAltCovers,
    unitCount, setUnitCount,
    mangaAuthors, setMangaAuthors,
    mangaArtists, setMangaArtists,
    volumeCovers, setVolumeCovers,
    mangaDescription, setMangaDescription,
    directors, setDirectors,
    cast, setCast,
    productionCompanies, setProductionCompanies,
    distributors, setDistributors,
    movieDescription, setMovieDescription,
    studios, setStudios,
    animeFormat, setAnimeFormat,
    airingStatus, setAiringStatus,
    airingDay, setAiringDay,
    watchStatus, setWatchStatus,
    episodesWatched, setEpisodesWatched,
    totalEpisodes, setTotalEpisodes,
    animeDescription, setAnimeDescription,
    season, setSeason,
    seasonYear, setSeasonYear,
    demographic, setDemographic,
    alternativeTitles, setAlternativeTitles,
    animeSource, setAnimeSource,
    episodeDuration, setEpisodeDuration,
    airedFrom, setAiredFrom,
    airedTo, setAiredTo,
    ageRating, setAgeRating,
    favoriteEpisode, setFavoriteEpisode,
    favoriteEpisodeNote, setFavoriteEpisodeNote,
    droppedAtEpisode, setDroppedAtEpisode,
    droppedReason, setDroppedReason,
    hasEpisodes, setHasEpisodes,
    episodes, setEpisodes,
    animeReview, setAnimeReview,
    rewatches, setRewatches,
    relatedItems, setRelatedItems,
    recommendedItems, setRecommendedItems,
    customFields, setCustomFields,
    seriesStatus, setSeriesStatus,
    seriesFormat, setSeriesFormat,
    seriesDescription, setSeriesDescription,
    showrunners, setShowrunners,
    writers, setWriters,
    network, setNetwork,
    country, setCountry,
    language, setLanguage,
    contentRating, setContentRating,
    hasSeasons, setHasSeasons,
    seasons, setSeasons,
    seriesReview, setSeriesReview,
    musicSource, setMusicSource,
    vinylCondition, setVinylCondition,
    producers, setProducers,
    musicReview, setMusicReview,
    mangaSource, setMangaSource,
    novelFormat, setNovelFormat,
    mediaOwnership, setMediaOwnership,
    discCount, setDiscCount,
    mangadexId, setMangadexId,
    metronId, setMetronId,
    magazine, setMagazine,
    mangaReview, setMangaReview,
    hasChapters, setHasChapters,
    chapters, setChapters,
    bookStatus, setBookStatus,
    bookFormat, setBookFormat,
    bookSource, setBookSource,
    pagesRead, setPagesRead,
    totalPages, setTotalPages,
    publisher, setPublisher,
    saga, setSaga,
    sagaIndex, setSagaIndex,
    isbn, setIsbn,
    translator, setTranslator,
    bookReview, setBookReview,
    visualNovelStatus, setVisualNovelStatus,
    vnLength, setVnLength,
    vnLengthHours, setVnLengthHours,
    vnEngine, setVnEngine,
    vnOriginalLanguage, setVnOriginalLanguage,
    vnLanguages, setVnLanguages,
    vnAliases, setVnAliases,
    vnCharacters, setVnCharacters,
    vnStaff, setVnStaff,
    vnScreenshots, setVnScreenshots,
    vnCovers, setVnCovers,
    vnEditions, setVnEditions,
    vnPublishers, setVnPublishers,
    vnCommunityRating, setVnCommunityRating,
    vnDevStatus, setVnDevStatus,
    vnDescription, setVnDescription,
    vnReview, setVnReview,
    vndbId, setVndbId,
    nsfw, setNsfw,
    movieSource, setMovieSource,
    movieReview, setMovieReview,
    gameSource, setGameSource,
    originalWorkId, setOriginalWorkId,
    gameReview, setGameReview,
    franchise, setFranchise,
    basedOnItemId, setBasedOnItemId,
    watchedWhere, setWatchedWhere,
    movieBanner, setMovieBanner,
    hasSpoilers, setHasSpoilers,
    timesWatched, setTimesWatched,
    pubStatus, setPubStatus,
    readingStatus, setReadingStatus,
    chaptersRead, setChaptersRead,
    totalChapters, setTotalChapters,
    volumesRead, setVolumesRead,
    totalVolumesM, setTotalVolumesM,
    startDate, setStartDate,
    startYear, setStartYear,
    endYear, setEndYear,
    units, setUnits,
  }
}

export type ItemFormState = ReturnType<typeof useItemFormState>
