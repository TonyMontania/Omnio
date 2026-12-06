import { describe, it, expect } from 'vitest'
import { averageRating, seasonBars, ratingRows, ratingBand, hasChart } from './seasonRatings'
import type { Season } from '../types'

const ep = (id: string, rating?: number) => ({ id, number: id, rating })

describe('seasonRatings', () => {
  it('averages only rated episodes', () => {
    expect(averageRating([ep('1', 4), ep('2'), ep('3', 3)])).toBe(3.5)
    expect(averageRating([ep('1')])).toBeUndefined()
  })

  it('prefers the season rating, falls back to the episode average', () => {
    const seasons: Season[] = [
      { id: 'a', number: '1', rating: 4.5, episodes: [ep('1', 2)] },
      { id: 'b', number: '2', episodes: [ep('1', 3), ep('2', 4)] },
      { id: 'c', number: '3' },
    ]
    expect(seasonBars(seasons)).toEqual([
      { id: 'a', number: '1', value: 4.5, averaged: false },
      { id: 'b', number: '2', value: 3.5, averaged: true },
    ])
  })

  it('keeps unrated cells in rows that have any rating', () => {
    const rows = ratingRows([
      { id: 'a', label: 'S1', episodes: [ep('1', 5), ep('2')] },
      { id: 'b', label: 'S2', episodes: [ep('1')] },
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0].cells.map((c) => c.rating)).toEqual([5, undefined])
  })

  it('bands ratings and decides when a chart is worth it', () => {
    expect([0, 0.5, 1, 2.5, 5].map(ratingBand)).toEqual([0, 1, 1, 3, 5])
    expect(hasChart([], [])).toBe(false)
    expect(hasChart([{ id: 'a', number: '1', value: 3, averaged: false }], [])).toBe(false)
    expect(hasChart([], ratingRows([{ id: 'a', label: 'S1', episodes: [ep('1', 2), ep('2', 3)] }]))).toBe(true)
  })
})
