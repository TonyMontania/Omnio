import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { findMatch, itemFor, jellyfinUsers, normalizeTitle, parseMediaServer, patchFor } from './mediaServer'

const plex = {
  sections: [
    {
      type: 'movie',
      items: [
        { title: 'Arrival', year: 2016, viewCount: 2, lastViewedAt: 1700000000, userRating: 9, Guid: [{ id: 'imdb://tt2543164' }, { id: 'tmdb://329865' }] },
        { title: 'Unseen', year: 2020 },
      ],
    },
    { type: 'show', items: [{ title: 'Dark', year: 2017, leafCount: 26, viewedLeafCount: 10, lastViewedAt: 1700000000 }] },
  ],
}

const jellyfin = {
  items: [
    { Name: 'Arrival', Type: 'Movie', ProductionYear: 2016, ProviderIds: { Imdb: 'tt2543164' }, UserData: { Played: true, PlayCount: 0, LastPlayedDate: '2024-03-01T20:00:00Z' } },
    { Name: 'Not yet', Type: 'Movie', UserData: { Played: false } },
    { Name: 'Dark', Type: 'Series', Id: 's1', ProductionYear: 2017, ProviderIds: { Tmdb: '70523' } },
  ],
  episodes: [
    { SeriesId: 's1', UserData: { LastPlayedDate: '2024-01-02T00:00:00Z' } },
    { SeriesId: 's1', UserData: { LastPlayedDate: '2024-02-05T00:00:00Z' } },
  ],
}

const kodi = {
  movies: [{ title: 'Arrival', year: 2016, playcount: 1, lastplayed: '2023-05-06 21:00:00', userrating: 8, uniqueid: { imdb: 'tt2543164' } }],
  tvshows: [{ title: 'Dark', year: 2017, episode: 26, watchedepisodes: 26, lastplayed: '0000-00-00 00:00:00', uniqueid: { tmdb: '70523' } }],
}

describe('parseMediaServer', () => {
  it('reads Plex sections and skips what was never played', () => {
    const rows = parseMediaServer('plex', plex)
    expect(rows.map((r) => r.title)).toEqual(['Arrival', 'Dark'])
    expect(rows[0]).toMatchObject({ kind: 'movie', year: '2016', watched: 2, rating: 4.5, imdbId: 'tt2543164', tmdbId: 329865, lastWatchedAt: '2023-11-14' })
    expect(rows[1]).toMatchObject({ kind: 'show', watched: 10, totalEpisodes: 26 })
  })

  it('counts watched Jellyfin episodes per show', () => {
    const rows = parseMediaServer('jellyfin', jellyfin)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ title: 'Arrival', watched: 1, lastWatchedAt: '2024-03-01', imdbId: 'tt2543164' })
    expect(rows[1]).toMatchObject({ title: 'Dark', kind: 'show', watched: 2, lastWatchedAt: '2024-02-05', tmdbId: 70523 })
  })

  it('reads Kodi movies and shows, ignoring empty dates', () => {
    const rows = parseMediaServer('kodi', kodi)
    expect(rows[0]).toMatchObject({ title: 'Arrival', rating: 4, lastWatchedAt: '2023-05-06' })
    expect(rows[1]).toMatchObject({ title: 'Dark', watched: 26, totalEpisodes: 26, lastWatchedAt: undefined })
  })

  it('merges the same title from two server libraries', () => {
    const twice = { sections: [plex.sections[0], { type: 'movie', items: [{ title: 'Arrival', year: 2016, viewCount: 5 }] }] }
    const rows = parseMediaServer('plex', twice)
    expect(rows.filter((r) => r.title === 'Arrival')).toHaveLength(1)
    expect(rows[0].watched).toBe(5)
  })

  it('survives answers with nothing in them', () => {
    expect(parseMediaServer('plex', {})).toEqual([])
    expect(parseMediaServer('jellyfin', null)).toEqual([])
    expect(parseMediaServer('kodi', { movies: null })).toEqual([])
  })
})

describe('matching and patches', () => {
  const library = [
    { id: 'm1', categoryId: 'peliculas', title: 'Arrival', imdbId: 'tt2543164', createdAt: 0 },
    { id: 'm2', categoryId: 'peliculas', title: 'Amélie', releaseYear: '2001', createdAt: 0 },
    { id: 's1', categoryId: 'series', title: 'Dark', episodesWatched: '4', seriesStatus: 'plan_to_watch', createdAt: 0 },
  ] as unknown as Item[]

  it('matches by id first, then by title and year', () => {
    const [arrival, dark] = parseMediaServer('plex', plex)
    expect(findMatch(library, { ...arrival, title: 'Arrival (2016)' })?.id).toBe('m1')
    expect(findMatch(library, dark)?.id).toBe('s1')
    expect(findMatch(library, { key: 'x', kind: 'movie', title: 'Amelie', year: '2001', watched: 1 })?.id).toBe('m2')
    expect(findMatch(library, { key: 'x', kind: 'movie', title: 'Amelie', year: '1999', watched: 1 })).toBeUndefined()
    expect(normalizeTitle('Fast & Furious')).toBe(normalizeTitle('Fast and Furious'))
  })

  it('fills what is missing and keeps what the library already has', () => {
    const [arrival, dark] = parseMediaServer('plex', plex)
    expect(patchFor(library[0], arrival)).toEqual({ consumed: true, finishedAt: '2023-11-14', rating: 4.5 })
    expect(patchFor({ ...library[0], consumed: true, finishedAt: '2020-01-01', rating: 3 } as Item, arrival)).toBeNull()
    expect(patchFor(library[2], dark)).toEqual({ episodesWatched: '10', totalEpisodes: '26', seriesStatus: 'watching' })
  })

  it('creates new items for rows with no match', () => {
    const [arrival, dark] = parseMediaServer('plex', plex)
    expect(itemFor(arrival, 1)).toMatchObject({ categoryId: 'peliculas', title: 'Arrival', consumed: true, rating: 4.5, createdAt: 1 })
    expect(itemFor(dark, 1)).toMatchObject({ categoryId: 'series', seriesStatus: 'watching', episodesWatched: '10', totalEpisodes: '26' })
  })

  it('reads the user list out of a Jellyfin error', () => {
    expect(jellyfinUsers('users:Ana, Leo')).toEqual(['Ana', 'Leo'])
    expect(jellyfinUsers('Jellyfin 401')).toBeNull()
  })
})
