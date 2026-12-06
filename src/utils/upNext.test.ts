import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { markNextDone, nextUnit } from './upNext'

const base = { id: '1', title: 'x', createdAt: 0 }

describe('upNext', () => {
  it('finds the next episode, chapter or page', () => {
    expect(nextUnit({ ...base, categoryId: 'series', episodesWatched: '4', totalEpisodes: '10' } as Item)).toEqual({ unit: 'episode', number: 5, total: 10 })
    expect(nextUnit({ ...base, categoryId: 'manga', chaptersRead: '0' } as Item)).toEqual({ unit: 'chapter', number: 1, total: undefined })
    expect(nextUnit({ ...base, categoryId: 'series', episodesWatched: '10', totalEpisodes: '10' } as Item)).toBeNull()
  })

  it('notes when the next episode has not aired yet', () => {
    const now = 1_000_000_000_000
    const anime = { ...base, categoryId: 'anime', episodesWatched: '6', nextAiring: { episode: 7, airingAt: now / 1000 + 3600, checkedAt: 0 } } as Item
    expect(nextUnit(anime, now)?.airsAt).toBe(now + 3_600_000)
    const tv = { ...anime, nextAiring: { ...anime.nextAiring!, season: 2 } } as Item
    expect(nextUnit(tv, now)?.airsAt).toBeUndefined()
  })

  it('marks the next one done', () => {
    const item = { ...base, categoryId: 'libros', pagesRead: '99' } as Item
    expect(markNextDone(nextUnit(item)!)).toEqual({ pagesRead: '100' })
  })
})
