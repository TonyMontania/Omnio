import { describe, expect, it, vi } from 'vitest'
import type { AnyItem } from '../types'
import { pickSeries, syncChapters, tracksChapters, unreadChapters, type ChapterApi } from './chapterSync'

const NOW = 1_800_000_000_000
const item = (over: Partial<AnyItem> = {}): AnyItem =>
  ({ id: 'a', categoryId: 'manga', title: 'Chainsaw Man', createdAt: 0, mangaStatus: 'reading', chaptersRead: '220', ...over }) as AnyItem

const HITS = [
  { id: 1, title: 'Chainsaw Man dj - Kyou', hit: 'Chainsaw Man', type: 'Doujinshi', year: '2023' },
  { id: 2, title: 'Chainsaw Man', hit: 'Chainsaw Man', type: 'Manga', year: '2018' },
  { id: 3, title: 'Lollipop Chainsaw', type: 'Manga', year: '2012' },
]

function api(latest = 232): ChapterApi & { calls: string[] } {
  const calls: string[] = []
  return {
    calls,
    search: vi.fn(async (t: string) => { calls.push(`search ${t}`); return { ok: true as const, data: HITS } }),
    series: vi.fn(async (id: number) => { calls.push(`series ${id}`); return { ok: true as const, data: { id, latestChapter: latest, url: 'https://www.mangaupdates.com/series/x' } } }),
    sleep: async () => {},
  }
}

describe('MangaUpdates chapter check', () => {
  it('only follows what you are reading', () => {
    expect(tracksChapters(item())).toBe(true)
    expect(tracksChapters(item({ mangaStatus: 'completed' }))).toBe(false)
    expect(tracksChapters(item({ categoryId: 'libros' }))).toBe(false)
  })

  it('picks the novel for a light novel, and leaves novels out for manga', () => {
    const hits = [...HITS, { id: 4, title: 'Chainsaw Man', hit: 'Chainsaw Man', type: 'Novel', year: '2021' }]
    expect(pickSeries(hits, item({ categoryId: 'light_novels' }))?.id).toBe(4)
    expect(pickSeries(hits, item())?.id).toBe(2)
  })

  it('picks the series, not fan works named after it', () => {
    expect(pickSeries(HITS, item())?.id).toBe(2)
    expect(pickSeries(HITS, item({ title: 'Something Else' }))).toBeUndefined()
  })

  it('links, reads the latest chapter and stays quiet the first time', async () => {
    const a = api()
    const { patches, notices } = await syncChapters([item()], a, { now: NOW })
    expect(a.calls).toEqual(['search Chainsaw Man', 'series 2'])
    expect(patches[0].patch).toMatchObject({ mangaupdatesId: 2, latestChapter: { chapter: 232, checkedAt: NOW } })
    expect(notices).toEqual([])
    expect(unreadChapters({ ...item(), ...patches[0].patch } as AnyItem)).toBe(12)
  })

  it('announces a chapter that came out since the last check', async () => {
    const known = item({ mangaupdatesId: 2, latestChapter: { chapter: 231, checkedAt: NOW - 13 * 3600_000 } })
    const { notices } = await syncChapters([known], api(), { now: NOW })
    expect(notices).toEqual([{ id: 'a', title: 'Chainsaw Man', chapter: 232 }])
  })

  it('waits between checks and retries a missing match after a week', async () => {
    const fresh = item({ mangaupdatesId: 2, latestChapter: { chapter: 232, checkedAt: NOW - 3600_000 } })
    const unmatched = item({ id: 'b', mangaupdatesId: 0, mangaupdatesCheckedAt: NOW - 3600_000 })
    const a = api()
    const { patches } = await syncChapters([fresh, unmatched], a, { now: NOW })
    expect(a.calls).toEqual([])
    expect(patches).toEqual([])
  })
})
