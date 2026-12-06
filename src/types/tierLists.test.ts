import { describe, expect, it } from 'vitest'
import { addTier, fillFromRatings, newTierList, placeItem, removeTier, tierOf, unranked } from './tierLists'

const items = [
  { id: 'a', categoryId: 'anime', rating: 5 },
  { id: 'b', categoryId: 'anime', rating: 4 },
  { id: 'c', categoryId: 'anime', rating: 1.5 },
  { id: 'd', categoryId: 'anime' },
  { id: 'm', categoryId: 'manga', rating: 5 },
]

describe('tier lists', () => {
  it('starts with S to D and every title of its library unranked', () => {
    const list = newTierList('Anime', 'anime')
    expect(list.tiers.map((t) => t.label)).toEqual(['S', 'A', 'B', 'C', 'D'])
    expect(unranked(list, items).map((i) => i.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('moves a title between rows and keeps the order asked for', () => {
    let list = newTierList('Anime', 'anime')
    const [s, a] = list.tiers
    list = placeItem(list, 'a', s.id)
    list = placeItem(list, 'b', s.id, 'a')
    expect(list.rows[s.id]).toEqual(['b', 'a'])
    list = placeItem(list, 'a', a.id)
    expect(list.rows[s.id]).toEqual(['b'])
    expect(tierOf(list, 'a')).toBe(a.id)
    list = placeItem(list, 'a', null)
    expect(tierOf(list, 'a')).toBeNull()
  })

  it('fills from ratings without touching titles already placed', () => {
    let list = newTierList('Anime', 'anime')
    const [s, a, , , d] = list.tiers
    list = placeItem(list, 'a', d.id)
    list = fillFromRatings(list, items)
    expect(list.rows[d.id]).toEqual(['a', 'c'])
    expect(list.rows[a.id]).toEqual(['b'])
    expect(list.rows[s.id]).toEqual([])
    expect(tierOf(list, 'd')).toBeNull()
  })

  it('sends the titles of a removed row back to unranked', () => {
    let list = addTier(newTierList('All', 'all'))
    expect(list.tiers).toHaveLength(6)
    list = placeItem(list, 'm', list.tiers[0].id)
    list = removeTier(list, list.tiers[0].id)
    expect(unranked(list, items).map((i) => i.id)).toContain('m')
  })
})
