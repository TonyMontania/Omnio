import { describe, expect, it } from 'vitest'
import { parseWatchProviders } from './watchProviders'

describe('parseWatchProviders', () => {
  it('groups each country by how it can be watched, in TMDb order', () => {
    const r = parseWatchProviders({
      tmdbId: 1396,
      results: {
        AR: {
          link: 'https://www.themoviedb.org/tv/1396/watch?locale=AR',
          flatrate: [
            { provider_id: 2, provider_name: 'B', logo_path: '/b.png', display_priority: 5 },
            { provider_id: 1, provider_name: 'A', logo_path: '/a.png', display_priority: 1 },
          ],
          ads: [{ provider_id: 3, provider_name: 'C' }],
          free: [{ provider_id: 3, provider_name: 'C' }],
          buy: [{ provider_id: 4, provider_name: 'D' }],
        },
      },
    })!
    expect(r.tmdbId).toBe(1396)
    expect(r.regions.AR.stream.map((p) => p.name)).toEqual(['A', 'B'])
    expect(r.regions.AR.stream[0].logo).toBe('https://image.tmdb.org/t/p/w92/a.png')
    expect(r.regions.AR.free.map((p) => p.id)).toEqual([3])
    expect(r.regions.AR.rent).toEqual([])
    expect(r.regions.AR.buy[0].name).toBe('D')
  })

  it('returns null when the title wasn\'t found', () => {
    expect(parseWatchProviders(null)).toBeNull()
  })
})
