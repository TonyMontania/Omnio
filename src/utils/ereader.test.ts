import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { ereaderPatch, formatMinutes, fromKobo, fromKoreader, matchBook, readKoreaderHighlights, sessionStats } from './ereader'

const kobo = { id: 'b1', title: 'Dune', authors: ['Frank Herbert'], readStatus: 2, percent: 100, seconds: 36000, lastRead: '2024-05-01', series: 'Dune', seriesIndex: '1', highlights: [{ text: 'Fear is the mind-killer.', note: 'Litany', addedAt: '2024-04-02' }] }
const koreader = { id: '1', title: 'Dune', authors: ['Frank Herbert'], pages: 600, series: 'Dune #1', days: [
  { date: '2024-05-01', pages: 40, seconds: 3600, lastPage: 40, totalPages: 600 },
  { date: '2024-05-02', pages: 20, seconds: 1500, lastPage: 300, totalPages: 600 },
] }

describe('e-readers', () => {
  it('reads Kobo and KOReader books', () => {
    expect(fromKobo(kobo)).toMatchObject({ finished: true, percent: 1, sessions: [{ date: '2024-05-01', minutes: 600, source: 'kobo', total: true }], highlights: [{ text: 'Fear is the mind-killer.', note: 'Litany' }] })
    expect(fromKoreader(koreader)).toMatchObject({ percent: 0.5, finished: false, started: true, series: 'Dune', seriesIndex: '1', lastRead: '2024-05-02', sessions: [{ date: '2024-05-01', minutes: 60, pages: 40 }, { date: '2024-05-02', minutes: 25, pages: 20 }] })
  })

  it('moves a library book forward and never back', () => {
    const item = { id: 'x', categoryId: 'libros', title: 'Dune', bookStatus: 'plan_to_read', totalPages: '612', highlights: [{ id: 'h', text: 'Fear is the mind-killer.', note: 'Litany' }] } as AnyItem
    const patch = ereaderPatch(item, fromKoreader(koreader)!)
    expect(patch).toMatchObject({ bookStatus: 'reading', pagesRead: '306' })
    expect(patch.readingSessions).toHaveLength(2)
    expect(ereaderPatch({ ...item, bookStatus: 'completed', pagesRead: '612' }, fromKoreader(koreader)!)).not.toHaveProperty('bookStatus')
    const done = ereaderPatch(item, fromKobo(kobo)!)
    expect(done).toMatchObject({ bookStatus: 'completed', consumed: true, finishedAt: '2024-05-01', pagesRead: '612' })
    expect(done.highlights).toBeUndefined()
  })

  it('replaces its own sessions on a second sync', () => {
    const item = { id: 'x', categoryId: 'libros', title: 'Dune', readingSessions: [{ id: 'a', date: '2024-05-01', minutes: 10, source: 'koreader' }, { id: 'b', date: '2024-04-01', minutes: 30, source: 'manual' }] } as AnyItem
    const sessions = ereaderPatch(item, fromKoreader(koreader)!).readingSessions!
    expect(sessions.map((s) => [s.date, s.minutes, s.source])).toEqual([['2024-04-01', 30, 'manual'], ['2024-05-01', 60, 'koreader'], ['2024-05-02', 25, 'koreader']])
  })

  it('creates new books and finds existing ones', () => {
    expect(ereaderPatch(undefined, fromKobo(kobo)!)).toMatchObject({ title: 'Dune', authors: ['Frank Herbert'], saga: 'Dune', sagaIndex: '1', bookFormat: 'ebook', bookStatus: 'completed' })
    const items = [{ id: 'a', categoryId: 'libros', title: 'DUNE', authors: ['Someone'] }, { id: 'b', categoryId: 'libros', title: 'Dune', authors: ['Frank Herbert'] }] as AnyItem[]
    expect(matchBook(items, 'Dune', ['Frank Herbert'])?.id).toBe('b')
    expect(formatMinutes(750)).toBe('12 h 30 min')
  })

  it('reads KOReader highlight exports', () => {
    const json = JSON.stringify({ documents: [{ title: 'Dune', author: 'Frank Herbert', entries: [{ text: 'Fear', page: 12, time: 1714550400 }, { text: '' }] }] })
    expect(readKoreaderHighlights(json)).toEqual([{ title: 'Dune', author: 'Frank Herbert', highlights: [{ text: 'Fear', note: undefined, page: '12', addedAt: '2024-05-01' }] }])
  })
})

describe('session stats', () => {
  it('works out pace from dated sessions only', () => {
    const sessions = [
      { id: '1', date: '2024-05-01', minutes: 60, pages: 40 },
      { id: '2', date: '2024-05-01', minutes: 30, pages: 20 },
      { id: '3', date: '2024-05-03', minutes: 30 },
      { id: '4', date: '2024-05-04', minutes: 600, source: 'kobo' as const, total: true },
    ]
    expect(sessionStats(sessions)).toEqual({ minutes: 720, days: 2, pagesPerDay: 60, pagesPerHour: 40 })
    expect(sessionStats([])).toEqual({ minutes: 0, days: 0, pagesPerDay: undefined, pagesPerHour: undefined })
  })
})
