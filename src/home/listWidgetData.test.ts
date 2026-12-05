import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { dealCandidates, releaseOf, waitingForRelease } from './listWidgetData'

const item = (p: Partial<Item>): Item => ({ id: p.title ?? 'x', title: 'x', categoryId: 'videojuegos', createdAt: 0, ...p } as Item)
const now = new Date(2026, 11, 5)

describe('waiting for release', () => {
  it('reads the precision of the date', () => {
    expect(releaseOf(item({ releaseDate: '2027-03-14' }))?.precision).toBe('day')
    expect(releaseOf(item({ releaseDate: '2027-03' }))?.precision).toBe('month')
    expect(releaseOf(item({ releaseYear: '2027' }))?.precision).toBe('year')
    expect(releaseOf(item({}))).toBeNull()
  })

  it('keeps planned titles not out yet, soonest first', () => {
    const list = waitingForRelease([
      item({ title: 'Later', releaseDate: '2027-06-01' }),
      item({ title: 'Out', releaseDate: '2026-11-01' }),
      item({ title: 'Soon', releaseDate: '2026-12-20' }),
      item({ title: 'Playing', releaseDate: '2027-01-01', gameStatus: 'playing' }),
      item({ title: 'This month', releaseDate: '2026-12' }),
      item({ title: 'This year', releaseYear: '2026' }),
    ], now)
    expect(list.map((e) => e.item.title)).toEqual(['This year', 'This month', 'Soon', 'Later'])
  })
})

describe('deal candidates', () => {
  it('takes backlog games not marked as owned, newest first', () => {
    const list = dealCandidates([
      item({ title: 'Old', createdAt: 1 }),
      item({ title: 'New', createdAt: 5 }),
      item({ title: 'Owned', createdAt: 9, ownership: 'owned' }),
      item({ title: 'Done', createdAt: 9, gameStatus: 'completed' }),
      item({ title: 'Book', createdAt: 9, categoryId: 'libros' }),
    ])
    expect(list.map((g) => g.title)).toEqual(['New', 'Old'])
  })
})
