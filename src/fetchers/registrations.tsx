// Built-in fetcher registrations. Imported for side effects from
// `src/fetchers/index.ts`; each call to `registerFetcher` seeds the
// registry so `getFetchersFor(categoryId)` can enumerate every source
// wired to the current category. Lazy imports mirror the existing
// App.tsx behaviour — the modal JS is only pulled when the user
// actually opens a fetcher.

import { lazy, Suspense, createElement } from 'react'
import { registerFetcher, type FetcherContext, type FetcherRegistration } from './registry'
import { t } from '../i18n'

const AniDBFetcher       = lazy(() => import('../AniDBFetcher'))
const AniListFetcher     = lazy(() => import('../AniListFetcher'))
const ComicVineFetcher   = lazy(() => import('../ComicVineFetcher'))
const MetronFetcher      = lazy(() => import('../MetronFetcher'))
const ItunesFetcher      = lazy(() => import('../ItunesFetcher'))
const HardcoverFetcher   = lazy(() => import('../HardcoverFetcher'))
const GoogleBooksFetcher = lazy(() => import('../GoogleBooksFetcher'))
const IgdbFetcher        = lazy(() => import('../IgdbFetcher'))
const KitsuFetcher       = lazy(() => import('../KitsuFetcher'))
const ShikimoriFetcher   = lazy(() => import('../ShikimoriFetcher'))
const BangumiFetcher     = lazy(() => import('../BangumiFetcher'))
const MangaDexFetcher    = lazy(() => import('../MangaDexFetcher'))
const MusicBrainzFetcher = lazy(() => import('../MusicBrainzFetcher'))
const OpenLibraryFetcher = lazy(() => import('../OpenLibraryFetcher'))
const TmdbFetcher        = lazy(() => import('../TmdbFetcher'))
const VndbFetcher        = lazy(() => import('../VndbFetcher'))
const BggFetcher         = lazy(() => import('../collectibles/BggFetcher'))
const CardFetcher        = lazy(() => import('../collectibles/CardFetcher'))
const SteamGridDbPicker  = lazy(() => import('../SteamGridDbPicker'))
const PcgwFetcher        = lazy(() => import('./windows/PcgwFetcher'))
const SteamFetcher       = lazy(() => import('./windows/SteamFetcher'))
const AchievementsFetcher = lazy(() => import('./windows/AchievementsFetcher'))
const SpeedrunFetcher    = lazy(() => import('./windows/SpeedrunFetcher'))
const LicensesFetcher    = lazy(() => import('./windows/LicensesFetcher'))
const LyricsFetcher      = lazy(() => import('./windows/LyricsFetcher'))
const MusicHoardersFetcher = lazy(() => import('./windows/MusicHoardersFetcher'))
const VgmdbFetcher = lazy(() => import('./windows/VgmdbFetcher'))

// AniList/Kitsu/Jikan/TMDb split their behavior by "kind". Anything
// registered on both anime and manga (or peliculas and series) reads
// `ctx.kind` to pick the right mode. `resolveKind` is a small helper
// that turns categoryId into the fetcher's kind vocab when the caller
// didn't set it explicitly.
type AnimeMangaKind = 'anime' | 'manga'
const animeMangaKind = (categoryId: string, override?: string): AnimeMangaKind => {
  if (override === 'anime' || override === 'manga') return override
  if (categoryId === 'anime' || categoryId === 'donghua') return 'anime'
  return 'manga'
}
type MovieSeriesKind = 'movie' | 'tv'
const movieTvKind = (categoryId: string, override?: string): MovieSeriesKind => {
  if (override === 'movie' || override === 'tv') return override
  if (categoryId === 'series') return 'tv'
  return 'movie'
}

// Wraps `render()` output in Suspense so lazy children can settle.
const suspense = (child: React.ReactElement) =>
  createElement(Suspense, { fallback: null }, child)

const registrations: FetcherRegistration[] = [
  {
    id: 'anilist',
    label: t('AniList'),
    // comics_west is included for parity with the previous panel wiring
    // (the button was drawn unconditionally under `isMangaLike`); AniList
    // doesn't actually index western comics, so the fetch will typically
    // return no results there.
    categories: ['anime', 'donghua', 'manga', 'manhwa', 'manhua', 'comics_west', 'light_novels'],
    auth: 'none',
    hint: (cat) => (cat === 'anime' || cat === 'donghua') ? t('Metadata + cover + banner') : t('Metadata + cover'),
    render: (ctx: FetcherContext) => suspense(
      createElement(AniListFetcher, {
        initialQuery: ctx.initialQuery,
        // AniList's GraphQL schema uses uppercase MediaType enum values.
        // Light novels are MANGA there, narrowed to the NOVEL format.
        kind: ctx.categoryId === 'light_novels' ? 'NOVEL' : animeMangaKind(ctx.categoryId, ctx.kind) === 'anime' ? 'ANIME' : 'MANGA',
        categoryId: ctx.categoryId,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  // MyAnimeList (via Jikan) intentionally NOT registered — the free
  // proxy is chronically flaky and repeated failures were hurting the
  // fetch panel's usefulness. The JikanFetcher component is still on
  // disk and importing it still works, so re-adding a registration
  // later is a two-line change.
  {
    id: 'kitsu',
    label: t('Kitsu'),
    // Kitsu tackles anime, manga and light novels. Western comics use ComicVine.
    categories: ['anime', 'donghua', 'manga', 'manhwa', 'manhua', 'light_novels'],
    auth: 'none',
    hint: t('Fallback when other sources miss it'),
    render: (ctx: FetcherContext) => suspense(
      createElement(KitsuFetcher, {
        initialQuery: ctx.initialQuery,
        kind: animeMangaKind(ctx.categoryId, ctx.kind),
        categoryId: ctx.categoryId,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'bangumi',
    label: t('Bangumi'),
    categories: ['anime', 'donghua', 'manga', 'manhwa', 'manhua', 'light_novels'],
    auth: 'none',
    hint: t('Best for donghua and manhua · Chinese / Japanese names'),
    render: (ctx: FetcherContext) => suspense(
      createElement(BangumiFetcher, {
        initialQuery: ctx.initialQuery,
        kind: animeMangaKind(ctx.categoryId, ctx.kind),
        categoryId: ctx.categoryId,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'shikimori',
    label: t('Shikimori'),
    categories: ['anime', 'donghua', 'manga', 'manhwa', 'manhua', 'light_novels'],
    auth: 'none',
    hint: t('Russian names alongside romaji and English'),
    render: (ctx: FetcherContext) => suspense(
      createElement(ShikimoriFetcher, {
        initialQuery: ctx.initialQuery,
        kind: animeMangaKind(ctx.categoryId, ctx.kind),
        categoryId: ctx.categoryId,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'anidb',
    label: t('AniDB'),
    categories: ['anime', 'donghua'],
    auth: 'anidbClient',
    hint: t('Weighted tags + tighter refs · paste AID'),
    render: (ctx: FetcherContext) => suspense(
      createElement(AniDBFetcher, {
        anidbClient: ctx.settings.anidbClient,
        categoryId: ctx.categoryId,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'mangadex',
    label: t('MangaDex'),
    categories: ['manga', 'manhwa', 'manhua'],
    auth: 'none',
    hint: t('Deep catalog incl. obscure titles'),
    render: (ctx: FetcherContext) => suspense(
      createElement(MangaDexFetcher, {
        initialQuery: ctx.initialQuery,
        categoryId: ctx.categoryId,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'comicvine',
    label: t('ComicVine'),
    categories: ['comics_west'],
    auth: 'comicvineApiKey',
    hint: t('Marvel, DC, Image, indies + creator credits'),
    render: (ctx: FetcherContext) => suspense(
      createElement(ComicVineFetcher, {
        apiKey: ctx.settings.comicvineApiKey,
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'metron',
    label: t('Metron'),
    categories: ['comics_west'],
    auth: 'metron',
    hint: t('Free comic database: series, creators and weekly releases'),
    render: (ctx: FetcherContext) => suspense(
      createElement(MetronFetcher, {
        auth: { metronUser: ctx.settings.metronUser, metronPassword: ctx.settings.metronPassword },
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'tmdb',
    label: t('TMDb'),
    categories: ['peliculas', 'series'],
    auth: 'tmdbApiKey',
    hint: (cat) => cat === 'series' ? t('Cast, seasons, network, dates, genres') : t('Cast, crew, backdrop, dates, genres'),
    render: (ctx: FetcherContext) => suspense(
      createElement(TmdbFetcher, {
        apiKey: ctx.settings.tmdbApiKey,
        initialQuery: ctx.initialQuery,
        kind: movieTvKind(ctx.categoryId, ctx.kind),
        categoryId: ctx.categoryId,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'igdb',
    label: t('IGDB'),
    categories: ['videojuegos'],
    auth: 'igdb',
    hint: t('Full metadata — devs, publishers, platforms, genres'),
    render: (ctx: FetcherContext) => suspense(
      createElement(IgdbFetcher, {
        clientId: ctx.settings.igdbClientId,
        clientSecret: ctx.settings.igdbClientSecret,
        initialQuery: ctx.initialQuery,
        // IGDB is the only source that passes hints (parentGameTitle for
        // franchise seeding) — everyone else drops the arg.
        onApply: (p, c, b, h) => ctx.onApply(p, c, b, h),
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'steamgriddb',
    label: t('SteamGridDB'),
    categories: ['videojuegos'],
    auth: 'sgdbApiKey',
    hint: t('Cover, banner and logo artwork'),
    render: (ctx: FetcherContext) => ctx.game ? suspense(
      createElement(SteamGridDbPicker, {
        apiKey: ctx.settings.sgdbApiKey,
        initialQuery: ctx.initialQuery,
        kinds: ['grids', 'heroes', 'logos'],
        onPick: ctx.game.onArtwork,
        onClose: ctx.onClose,
      }),
    ) : null,
  },
  {
    id: 'pcgamingwiki',
    label: t('PCGamingWiki'),
    categories: ['videojuegos'],
    auth: 'none',
    hint: t('Where the game keeps its saves and settings'),
    render: (ctx: FetcherContext) => ctx.game ? suspense(
      createElement(PcgwFetcher, {
        gameTitle: ctx.initialQuery,
        pcgwPage: ctx.game.pcgwPage,
        onPageMatched: ctx.game.onPcgwPage,
        onClose: ctx.onClose,
      }),
    ) : null,
  },
  {
    id: 'steam',
    label: t('Steam'),
    categories: ['videojuegos'],
    auth: 'none',
    hint: t('Steam Deck and ProtonDB ratings, and your screenshots'),
    render: (ctx: FetcherContext) => ctx.game ? suspense(
      createElement(SteamFetcher, {
        gameTitle: ctx.initialQuery,
        categoryId: ctx.categoryId,
        storeLinks: ctx.game.storeLinks,
        onStoreLinks: ctx.game.onStoreLinks,
        deckCompat: ctx.game.deckCompat,
        onDeckCompat: ctx.game.onDeckCompat,
        protonRating: ctx.game.protonRating,
        onProtonRating: ctx.game.onProtonRating,
        screenshots: ctx.game.screenshots,
        onScreenshots: ctx.game.onScreenshots,
        onClose: ctx.onClose,
      }),
    ) : null,
  },
  {
    id: 'achievements',
    label: t('Achievements'),
    categories: ['videojuegos'],
    auth: 'none',
    hint: t('Steam, Xbox, PlayStation and RetroAchievements'),
    render: (ctx: FetcherContext) => ctx.game ? suspense(
      createElement(AchievementsFetcher, {
        gameTitle: ctx.initialQuery,
        storeLinks: ctx.game.storeLinks,
        achievements: ctx.game.achievements,
        onAchievements: ctx.game.onAchievements,
        accounts: ctx.settings,
        onClose: ctx.onClose,
      }),
    ) : null,
  },
  {
    id: 'speedruncom',
    label: 'speedrun.com',
    categories: ['videojuegos'],
    auth: 'none',
    hint: t('Your personal bests'),
    render: (ctx: FetcherContext) => ctx.game ? suspense(
      createElement(SpeedrunFetcher, {
        gameTitle: ctx.initialQuery,
        runs: ctx.game.speedruns,
        onRuns: ctx.game.onSpeedruns,
        user: ctx.settings.speedrunUser,
        onClose: ctx.onClose,
      }),
    ) : null,
  },
  {
    id: 'mangaupdates',
    label: t('MangaUpdates'),
    categories: ['manga', 'manhwa', 'manhua', 'comics_west', 'light_novels'],
    auth: 'none',
    hint: t('Who publishes it in English and Spanish'),
    render: (ctx: FetcherContext) => ctx.manga ? suspense(
      createElement(LicensesFetcher, {
        item: ctx.manga.item,
        value: ctx.manga.licenses,
        onChange: ctx.manga.onLicenses,
        onClose: ctx.onClose,
      }),
    ) : null,
  },
  {
    id: 'lrclib',
    label: t('LRCLIB'),
    categories: ['musica'],
    auth: 'none',
    hint: t('Lyrics for every track'),
    render: (ctx: FetcherContext) => ctx.music ? suspense(
      createElement(LyricsFetcher, {
        tracks: ctx.music.tracks,
        mainArtist: ctx.music.artist,
        albumTitle: ctx.initialQuery,
        onLyrics: ctx.music.onLyrics,
        onClose: ctx.onClose,
      }),
    ) : null,
  },
  {
    id: 'musichoarders',
    label: t('Music Hoarders'),
    categories: ['musica'],
    auth: 'none',
    hint: t('Covers from Apple Music, Deezer, Bandcamp and more'),
    render: (ctx: FetcherContext) => ctx.music ? suspense(
      createElement(MusicHoardersFetcher, {
        artist: ctx.music.artist,
        album: ctx.initialQuery,
        country: ctx.settings.priceCountry,
        onCover: ctx.music.onCover,
        onClose: ctx.onClose,
      }),
    ) : null,
  },
  {
    id: 'musicbrainz',
    label: t('MusicBrainz'),
    categories: ['musica'],
    auth: 'none',
    hint: t('Releases, tracklist, artists + Cover Art'),
    render: (ctx: FetcherContext) => suspense(
      createElement(MusicBrainzFetcher, {
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'itunes',
    label: t('iTunes'),
    categories: ['musica'],
    auth: 'none',
    hint: t('High-resolution covers, up to 3000 px'),
    render: (ctx: FetcherContext) => suspense(
      createElement(ItunesFetcher, {
        initialQuery: ctx.initialQuery,
        country: ctx.settings.priceCountry,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'vgmdb',
    label: t('VGMdb'),
    categories: ['musica'],
    auth: 'none',
    hint: t('Game and anime soundtracks: catalog, credits, tracklist, cover'),
    render: (ctx: FetcherContext) => suspense(
      createElement(VgmdbFetcher, {
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'vndb',
    label: t('VNDB'),
    categories: ['visual_novels'],
    auth: 'none',
    hint: t('Metadata + tags + staff + characters + cover'),
    render: (ctx: FetcherContext) => suspense(
      createElement(VndbFetcher, {
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'openlibrary',
    label: t('OpenLibrary'),
    categories: ['libros'],
    auth: 'none',
    hint: t('Authors, publisher, page count, ISBN + cover'),
    render: (ctx: FetcherContext) => suspense(
      createElement(OpenLibraryFetcher, {
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'googlebooks',
    label: t('Google Books'),
    categories: ['libros'],
    auth: 'none',
    hint: t('More editions in Spanish and other languages'),
    render: (ctx: FetcherContext) => suspense(
      createElement(GoogleBooksFetcher, {
        apiKey: ctx.settings.googleBooksApiKey,
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'hardcover',
    label: t('Hardcover'),
    categories: ['libros'],
    auth: 'hardcover',
    hint: t('Series, translator, genres and cover'),
    render: (ctx: FetcherContext) => suspense(
      createElement(HardcoverFetcher, {
        token: ctx.settings.hardcoverToken,
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  {
    id: 'bgg',
    label: t('BoardGameGeek'),
    categories: ['board_games'],
    auth: 'bgg',
    hint: t('Players, length, weight, designers, mechanics and box art'),
    render: (ctx: FetcherContext) => suspense(
      createElement(BggFetcher, {
        token: ctx.settings.bggToken,
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  },
  ...([
    ['scryfall', 'Scryfall', 'magic', t('Magic: every printing, with its price')],
    ['pokemontcg', 'Pokémon TCG', 'pokemon', t('Pokémon cards by set, with TCGplayer prices')],
    ['ygoprodeck', 'YGOPRODeck', 'yugioh', t('Yu-Gi-Oh! cards by set, with prices')],
  ] as const).map(([id, label, game, hint]): FetcherRegistration => ({
    id,
    label,
    categories: ['tcg_cards'],
    auth: 'none',
    hint,
    render: (ctx: FetcherContext) => suspense(
      createElement(CardFetcher, {
        game,
        initialQuery: ctx.initialQuery,
        onApply: ctx.onApply,
        onClose: ctx.onClose,
      }),
    ),
  })),
]

for (const reg of registrations) registerFetcher(reg)
