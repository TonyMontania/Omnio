import { describe, expect, it } from 'vitest'
import { comicCategory, fromAniList, fromKitsu, fromMal, fromShikimori, toItem } from './listImport'

describe('AniList lists', () => {
  const entry = (media: Record<string, unknown>, rest: Record<string, unknown> = {}) => ({
    status: 'CURRENT', score: 8.5, progress: 12, progressVolumes: 0, repeat: 0, notes: null,
    startedAt: { year: 2024, month: 3, day: 5 }, completedAt: { year: null },
    media: { id: 1, idMal: 2, format: 'TV', countryOfOrigin: 'JP', episodes: 24, title: { romaji: 'Sousou no Frieren', english: 'Frieren: Beyond Journey\'s End' }, synonyms: [], coverImage: { extraLarge: 'https://x/f.jpg' }, ...media },
    ...rest,
  })

  it('reads an anime entry', () => {
    const e = fromAniList(entry({}), 'anime')!
    expect(e).toMatchObject({
      category: 'anime', anilistId: 1, id: 2, title: 'Frieren: Beyond Journey\'s End', altTitles: ['Sousou no Frieren'],
      cover: 'https://x/f.jpg', watched: '12', totalEpisodes: '24', score: 8.5, status: 'Watching', startDate: '2024-03-05', finishDate: undefined,
    })
    const item = toItem(e)
    expect(item).toMatchObject({ categoryId: 'anime', watchStatus: 'watching', episodesWatched: '12', rating: 4.25, startDate: '2024-03-05', anilistId: 1 })
  })

  it('sends Korean and Chinese comics and light novels to their libraries', () => {
    expect(fromAniList(entry({ format: 'MANGA', countryOfOrigin: 'KR', chapters: 100 }, { status: 'PLANNING' }), 'manga')).toMatchObject({ category: 'manhwa', status: 'Plan to Read', readChapters: '12' })
    expect(toItem(fromAniList(entry({ format: 'MANGA', countryOfOrigin: 'CN' }), 'manga')!).categoryId).toBe('manhua')
    expect(fromAniList(entry({ format: 'NOVEL' }), 'manga')?.category).toBe('light_novels')
    expect(comicCategory('TW')).toBe('manhua')
    expect(comicCategory(undefined)).toBe('manga')
  })
})

describe('MyAnimeList lists', () => {
  it('reads an anime entry with its full-size cover', () => {
    const e = fromMal({
      status: 2, score: 7, tags: 'fantasy, adventure', num_watched_episodes: 26, anime_title: '.hack//Sign', anime_title_eng: '.hack//Sign',
      anime_num_episodes: 26, anime_id: 48, anime_media_type_string: 'TV', notes: '',
      anime_image_path: 'https://cdn.myanimelist.net/r/192x272/images/anime/1244/138851.jpg?s=efa0',
      start_date_string: '09-21-03',
    }, 'anime')!
    expect(e).toMatchObject({ id: 48, title: '.hack//Sign', altTitles: [], status: 'Completed', score: 7, tags: ['fantasy', 'adventure'], cover: 'https://cdn.myanimelist.net/images/anime/1244/138851.jpg' })
    // Dates are in the user's own format: not guessed.
    expect(e.startDate).toBeUndefined()
    expect(toItem(e)).toMatchObject({ watchStatus: 'completed', totalEpisodes: '26', rating: 3.5 })
  })

  it('reads manga, manhwa and light novels', () => {
    const m = (type: string, status = 1) => fromMal({ status, score: 0, num_read_chapters: 28, num_read_volumes: 0, manga_title: 'X', manga_english: 'Y', manga_num_chapters: 178, manga_num_volumes: 19, manga_id: 5, manga_media_type_string: type }, 'manga')
    expect(m('Manga')).toMatchObject({ category: 'manga', readChapters: '28', readVolumes: undefined, totalVolumes: '19', status: 'Reading', score: undefined, altTitles: ['Y'] })
    expect(m('Manhwa', 6)).toMatchObject({ category: 'manhwa', status: 'Plan to Read' })
    expect(m('Light Novel')).toMatchObject({ category: 'light_novels' })
  })
})

describe('Shikimori lists', () => {
  it('reads an anime rate', () => {
    const e = fromShikimori({
      score: 9, status: 'rewatching', episodes: 5, rewatches: 1, text: 'Again',
      anime: { id: 52991, name: 'Sousou no Frieren', russian: 'Провожающая в последний путь Фрирен', kind: 'tv', episodes: 28, image: { original: '/system/animes/original/52991.jpg?1711980457' } },
    }, 'anime')!
    expect(e).toMatchObject({
      category: 'anime', id: 52991, title: 'Sousou no Frieren', altTitles: ['Провожающая в последний путь Фрирен'],
      cover: 'https://shikimori.io/system/animes/original/52991.jpg', watched: '5', totalEpisodes: '28', score: 9, status: 'Watching', timesConsumed: 1, notes: 'Again',
    })
    expect(toItem(e)).toMatchObject({ watchStatus: 'watching', rating: 4.5 })
  })

  it('sends manhwa and novels to their libraries and skips missing posters', () => {
    const rate = (kind: string) => ({ score: 0, status: 'planned', chapters: 3, manga: { id: 1, name: 'X', kind, image: { original: '/assets/globals/missing_original.jpg' } } })
    expect(fromShikimori(rate('manhwa'), 'manga')).toMatchObject({ category: 'manhwa', readChapters: '3', status: 'Plan to Read', cover: undefined, score: undefined })
    expect(fromShikimori(rate('light_novel'), 'manga')?.category).toBe('light_novels')
    expect(fromShikimori({ manga: {} }, 'manga')).toBeNull()
  })
})

describe('Kitsu lists', () => {
  it('reads a library entry with its media', () => {
    const e = fromKitsu({
      status: 'completed', progress: 26, ratingTwenty: 17, startedAt: '2020-01-02T10:00:00.000Z', finishedAt: '2020-02-03T10:00:00.000Z', reconsumeCount: 0, notes: null,
      media: { canonicalTitle: 'Cowboy Bebop', titles: { en: 'Cowboy Bebop', ja_jp: 'カウボーイビバップ' }, episodeCount: 26, posterImage: { large: 'https://media.kitsu.app/anime/1/large.jpg' }, subtype: 'TV' },
    }, 'anime')!
    expect(e).toMatchObject({
      category: 'anime', title: 'Cowboy Bebop', altTitles: ['カウボーイビバップ'], cover: 'https://media.kitsu.app/anime/1/large.jpg',
      watched: '26', score: 8.5, status: 'Completed', startDate: '2020-01-02', finishDate: '2020-02-03',
    })
    expect(toItem(e)).toMatchObject({ watchStatus: 'completed', rating: 4.25, finishedAt: '2020-02-03' })
  })

  it('places manga by subtype', () => {
    const m = (subtype: string) => fromKitsu({ status: 'current', progress: 40, media: { canonicalTitle: 'Y', titles: {}, subtype } }, 'manga')
    expect(m('manhua')).toMatchObject({ category: 'manhua', readChapters: '40', status: 'Reading' })
    expect(m('novel')?.category).toBe('light_novels')
    expect(m('manga')?.category).toBe('manga')
  })
})
