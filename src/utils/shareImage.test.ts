import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { finishedInMonth, gridFor, monthsWithFinishes, stars, topRated, wrapLines, yearsWithRatings } from './shareImage'

const items = [
  { id: 'a', categoryId: 'libros', title: 'A', rating: 4, finishedAt: '2026-03-20' },
  { id: 'b', categoryId: 'peliculas', title: 'B', rating: 5, finishedAt: '2026-03-02T10:00:00Z' },
  { id: 'c', categoryId: 'libros', title: 'C', rating: 5, finishedAt: '2025-11-01' },
  { id: 'd', categoryId: 'libros', title: 'D', finishedAt: '2026-02-01' },
  { id: 'e', categoryId: 'libros', title: 'E', rating: 3 },
] as unknown as Item[]
const ids = (xs: Item[]) => xs.map((x) => x.id)

describe('share images', () => {
  it('picks what was finished in a month, in order', () => {
    expect(monthsWithFinishes(items)).toEqual(['2026-03', '2026-02', '2025-11'])
    expect(ids(finishedInMonth(items, '2026-03'))).toEqual(['b', 'a'])
    expect(ids(finishedInMonth(items, '2026-03', 'libros'))).toEqual(['a'])
  })

  it('ranks the top rated, newest first on ties', () => {
    expect(ids(topRated(items))).toEqual(['b', 'c', 'a', 'e'])
    expect(ids(topRated(items, 'libros', '2026'))).toEqual(['a'])
    expect(yearsWithRatings(items)).toEqual(['2026', '2025'])
  })

  it('fits covers as big as they can be', () => {
    expect(gridFor(1, 960, 1000, 10)).toMatchObject({ cols: 1, rows: 1, cellW: 750, cellH: 1000 })
    expect(gridFor(9, 960, 1060, 10)).toMatchObject({ cols: 3, rows: 3 })
    const g = gridFor(30, 960, 1060, 14)
    expect(g.rows * g.cellH + 14 * (g.rows - 1)).toBeLessThanOrEqual(1060)
    expect(g.cols * g.cellW + 14 * (g.cols - 1)).toBeLessThanOrEqual(960)
  })

  it('wraps and cuts text', () => {
    const m = (s: string) => s.length * 10
    expect(wrapLines(m, 'one two three four', 90, 3)).toEqual(['one two', 'three', 'four'])
    expect(wrapLines(m, 'one two three four', 90, 2)).toEqual(['one two', 'three…'])
    expect(wrapLines(m, 'abcdefghijklmno', 60, 1)).toEqual(['abcde…'])
    expect(stars(4.5)).toBe('★★★★½')
  })
})
