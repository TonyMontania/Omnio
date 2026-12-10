import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { formatVolumes, missingVolumes, parseVolumes, priceNumber, shelfCost, volumeShelves } from './physicalVolumes'

describe('physical volumes', () => {
  it('reads and writes volume ranges', () => {
    expect(parseVolumes('1-3, 5 7–8')).toEqual([1, 2, 3, 5, 7, 8])
    expect(parseVolumes('abc, 0')).toEqual([])
    expect(formatVolumes([5, 1, 2, 3, 8])).toBe('1–3, 5, 8')
  })

  it('lists what is missing up to the last volume out', () => {
    expect(missingVolumes({ totalVolumes: '6' }, [1, 2, 4])).toEqual([3, 5, 6])
    expect(missingVolumes({}, [1, 4])).toEqual([2, 3])
    expect(missingVolumes({ totalVolumes: '2' }, [1, 4])).toEqual([2, 3])
  })

  it('reads prices written in different ways', () => {
    expect(priceNumber('$9.99')).toBe(9.99)
    expect(priceNumber('12,50 €')).toBe(12.5)
    expect(priceNumber('ARS 8.500')).toBe(8500)
    expect(priceNumber('')).toBeUndefined()
    expect(shelfCost('$12', 48)).toBe('$48')
    expect(shelfCost('12,50 €', 25)).toBe('25 €')
  })

  it('puts series with gaps first', () => {
    const items = [
      { id: 'a', categoryId: 'manga', title: 'Complete', createdAt: 0, totalVolumes: '2', physicalVolumes: { owned: [1, 2] } },
      { id: 'b', categoryId: 'manga', title: 'Gaps', createdAt: 0, totalVolumes: '3', physicalVolumes: { owned: [1] } },
      { id: 'c', categoryId: 'manga', title: 'None', createdAt: 0 },
    ] as AnyItem[]
    expect(volumeShelves(items).map((s) => [s.item.title, s.missing])).toEqual([['Gaps', [2, 3]], ['Complete', []]])
  })
})
