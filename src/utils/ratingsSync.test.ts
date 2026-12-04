import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { ratingsFrom, ratingsLine, syncRatings, type RatingsApi } from './ratingsSync'

const NOW = 1_800_000_000_000
const ANSWER = {
  imdbId: 'tt0133093', imdbRating: '8.7', metascore: '73',
  ratings: [{ Source: 'Internet Movie Database', Value: '8.7/10' }, { Source: 'Rotten Tomatoes', Value: '83%' }, { Source: 'Metacritic', Value: '73/100' }],
}
const movie = (over: Partial<AnyItem> = {}) => ({ id: 'm', categoryId: 'peliculas', title: 'The Matrix', releaseYear: '1999', createdAt: 0, ...over }) as AnyItem

function api(answer: typeof ANSWER | null = ANSWER): RatingsApi & { asked: unknown[] } {
  const asked: unknown[] = []
  return { asked, lookup: async (q) => { asked.push(q); return { ok: true, data: answer } }, sleep: async () => {} }
}

describe('OMDb critics scores', () => {
  it('reads the three scores and skips N/A', () => {
    expect(ratingsFrom(ANSWER, NOW)).toEqual({ imdb: '8.7', rottenTomatoes: '83%', metacritic: '73', checkedAt: NOW })
    expect(ratingsFrom({ imdbRating: 'N/A', metascore: 'N/A', ratings: [] }, NOW)).toEqual({ checkedAt: NOW })
    expect(ratingsLine(ratingsFrom(ANSWER, NOW))).toBe('IMDb 8.7 · RT 83% · Metacritic 73')
    expect(ratingsLine({ checkedAt: NOW })).toBeNull()
  })

  it('looks a title up by name and year, then keeps its IMDb id', async () => {
    const a = api()
    const [p] = await syncRatings([movie(), { id: 'g', categoryId: 'videojuegos', title: 'X', createdAt: 0 } as AnyItem], a, { now: NOW })
    expect(a.asked).toEqual([{ imdbId: undefined, title: 'The Matrix', year: '1999', kind: 'movie' }])
    expect(p.patch).toMatchObject({ imdbId: 'tt0133093', externalRatings: { imdb: '8.7' } })
  })

  it('refreshes monthly and retries a miss after a week', async () => {
    const a = api(null)
    const fresh = movie({ externalRatings: { imdb: '8.7', checkedAt: NOW - 10 * 86400_000 } })
    const missed = movie({ id: 'x', externalRatings: { checkedAt: NOW - 8 * 86400_000 } })
    const patches = await syncRatings([fresh, missed], a, { now: NOW })
    expect(patches).toEqual([{ id: 'x', patch: { externalRatings: { checkedAt: NOW } } }])
  })
})
