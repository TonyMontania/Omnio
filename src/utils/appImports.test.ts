import { describe, expect, it } from 'vitest'
import { isTonkatsuCollection, isYamtrackCsv, readTonkatsu, readYamtrack, statusFields } from './appImports'

describe('Yamtrack CSV', () => {
  const csv = [
    'media_id,source,media_type,title,image,season_number,episode_number,score,status,notes,start_date,end_date,progress',
    '27205,tmdb,movie,Inception,https://image.tmdb.org/t/p/w500/x.jpg,,,8.5,Completed,Watched in cinema,2023-01-16 03:56:13+00:00,2023-01-16 06:00:00+00:00,',
    '1396,tmdb,tv,Breaking Bad,,,,10,In progress,,,,',
    '1396,tmdb,season,Breaking Bad,,1,,,In progress,,,,',
    '1396,tmdb,episode,Breaking Bad,,1,1,,Completed,,,,',
    '1396,tmdb,episode,Breaking Bad,,1,2,,Completed,,,,',
    '2,mal,manga,Berserk,,,,9,Paused,,,,364',
    '1942,igdb,game,,,,,,Planning,,,,',
    '9,manual,podcast,Some Show,,,,,Planning,,,,',
  ].join('\n')

  it('tells a Yamtrack file', () => {
    expect(isYamtrackCsv(csv)).toBe(true)
    expect(isYamtrackCsv('title,author\nA,B')).toBe(false)
  })

  it('brings each title to its library, episodes counted on their show', () => {
    const r = readYamtrack(csv)
    expect(r.items.map((i) => [i.categoryId, i.title])).toEqual([['peliculas', 'Inception'], ['series', 'Breaking Bad'], ['manga', 'Berserk']])
    expect(r.items[0]).toMatchObject({ consumed: true, rating: 4.5, notes: 'Watched in cinema', startDate: '2023-01-16', finishedAt: '2023-01-16', cover: 'https://image.tmdb.org/t/p/w500/x.jpg' })
    expect(r.items[1]).toMatchObject({ seriesStatus: 'watching', rating: 5, episodesWatched: '2' })
    expect(r.items[2]).toMatchObject({ mangaStatus: 'paused', chaptersRead: '364' })
    // A row with only an id can't be named; an unknown type has no library.
    expect(r.unnamed).toBe(1)
    expect(r.skipped).toBe(1)
  })
})

describe('Tonkatsu Box collections', () => {
  const full = {
    version: 3, format: 'full', name: 'Mine', author: 'me', created: '2025-02-02T12:00:00Z', user_data: true,
    items: [
      { media_type: 'game', external_id: 1234, platform_id: 19, comment: null, user_rating: 8.5, status: 'completed', completed_at: 1706880000, is_favorite: 1 },
      { media_type: 'movie', external_id: 550, status: 'planned' },
      { media_type: 'manga', external_id: 30002, source: 'anilist', status: 'in_progress', user_comment: 'Peak' },
      { media_type: 'manga', external_id: 7, source: 'anilist' },
      { media_type: 'anime', external_id: 1535, source: 'anilist', status: 'in_progress', current_episode: 12 },
      { media_type: 'tv_show', external_id: 999 },
      { media_type: 'custom', external_id: 1 },
    ],
    media: {
      games: [{ id: 1234, name: 'Game Name', cover_url: '//images.igdb.com/igdb/image/upload/t_thumb/abc.jpg', genres: 'Action|RPG', developers: 'Studio' }],
      movies: [{ tmdb_id: 550, title: 'Fight Club', poster_url: '/poster.jpg', genres: '["Drama"]', release_year: 1999 }],
      mangas: [
        { id: 30002, source: 'anilist', title: 'Berserk', title_english: 'Berserk', format: 'MANGA', country_of_origin: 'JP', chapters: 380 },
        { id: 7, source: 'anilist', title: 'Some Novel', format: 'NOVEL', country_of_origin: 'JP' },
      ],
      animes: [{ id: 1535, source: 'anilist', title: 'Death Note', title_english: 'Death Note', episodes: 37 }],
    },
  }

  it('tells a collection file', () => {
    expect(isTonkatsuCollection(full)).toBe(true)
    expect(isTonkatsuCollection({ items: [] })).toBe(false)
  })

  it('names titles from the media it carries', () => {
    const r = readTonkatsu(full)
    expect(r.items.map((i) => [i.categoryId, i.title])).toEqual([['videojuegos', 'Game Name'], ['peliculas', 'Fight Club'], ['manga', 'Berserk'], ['anime', 'Death Note']])
    expect(r.items[0]).toMatchObject({
      cover: 'https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg', genres: ['Action', 'RPG'], devs: ['Studio'],
      rating: 4.5, favorite: true, gameStatus: 'completed', finishedAt: '2024-02-02',
    })
    expect(r.items[1]).toMatchObject({ cover: 'https://image.tmdb.org/t/p/w500/poster.jpg', genres: ['Drama'], releaseYear: '1999', consumed: false })
    expect(r.items[2]).toMatchObject({ mangaStatus: 'reading', notes: 'Peak', totalChapters: '380' })
    expect(r.items[3]).toMatchObject({ watchStatus: 'watching', episodesWatched: '12', totalEpisodes: '37' })
    // The TV show has no media to name it; the novel and the custom item have no library.
    expect(r.unnamed).toBe(1)
    expect(r.skipped).toBe(2)
  })

  it('counts a light export\'s titles it can\'t name', () => {
    const r = readTonkatsu({ version: 3, format: 'light', name: 'x', author: 'y', created: '', items: [{ media_type: 'movie', external_id: 550 }] })
    expect(r).toEqual({ items: [], unnamed: 1, skipped: 0 })
  })

  it('sets each library\'s own status', () => {
    expect(statusFields('videojuegos', 'paused')).toEqual({ gameStatus: 'backlog' })
    expect(statusFields('manhwa', 'done')).toEqual({ mangaStatus: 'completed' })
    expect(statusFields('musica', 'done')).toEqual({ consumed: true })
  })
})
