import { describe, it, expect } from 'vitest'
import { watchOrder, matchMedia, mediaToItem, isExtra, type FranchiseMedia } from './watchOrder'
import type { AnyItem } from '../types'

const m = (id: number, english: string, year: number, month: number, format = 'TV', extra: Partial<FranchiseMedia> = {}): FranchiseMedia =>
  ({ id, title: { english, romaji: `${english} (romaji)` }, format, startDate: { year, month }, ...extra })
const item = (o: Partial<AnyItem>): AnyItem => ({ id: o.title ?? 'x', categoryId: 'anime', title: 'x', createdAt: 0, tags: [], ...o } as AnyItem)

describe('watchOrder', () => {
  it('orders by release date and flags extras', () => {
    const order = watchOrder([m(3, 'S2', 2017, 4), m(1, 'S1', 2013, 4), m(2, 'OVA', 2013, 12, 'OVA'), { id: 9, title: { romaji: 'TBA' } }], [])
    expect(order.map((e) => e.media.id)).toEqual([1, 2, 3, 9])
    expect(order.map((e) => e.extra)).toEqual([false, true, false, false])
    expect(isExtra('SPECIAL')).toBe(true)
  })

  it('matches by AniList id first, then by any name', () => {
    const lib = [item({ title: 'Shingeki no Kyojin', anilistId: 16498 }), item({ title: 'Other', alternativeTitles: ['S2 (romaji)'], watchStatus: 'completed' })]
    expect(matchMedia(m(16498, 'Attack on Titan', 2013, 4), lib)?.title).toBe('Shingeki no Kyojin')
    const order = watchOrder([m(5, 'S2', 2017, 4)], lib)
    expect(order[0].mine?.title).toBe('Other')
    expect(order[0].watched).toBe(true)
  })

  it('builds a new entry from a media', () => {
    const it = mediaToItem(m(7, 'Lost Girls', 2017, 12, 'OVA', { episodes: 2, seasonYear: 2017, season: 'FALL' }), 'anime', 'Attack on Titan')
    expect(it).toMatchObject({
      categoryId: 'anime', title: 'Lost Girls', alternativeTitles: ['Lost Girls (romaji)'], anilistId: 7,
      animeFormat: 'ova', totalEpisodes: '2', seasonYear: '2017', season: 'fall', airedFrom: '2017-12-01',
      franchise: 'Attack on Titan', watchStatus: 'plan_to_watch',
    })
  })
})
