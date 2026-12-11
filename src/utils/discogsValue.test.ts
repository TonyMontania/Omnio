import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { matchReleases, readEstimate, readStats, totals } from './discogsValue'

describe('discogs value', () => {
  it('reads the marketplace stats and the estimate', () => {
    expect(readStats({ lowest_price: { currency: 'USD', value: 24.5 }, num_for_sale: 12 }, '2026-12-11')).toEqual({ value: 24.5, currency: 'USD', forSale: 12, checkedAt: '2026-12-11' })
    expect(readStats({ lowest_price: null, num_for_sale: 0 }, '2026-12-11')).toEqual({ value: undefined, currency: undefined, forSale: 0, checkedAt: '2026-12-11' })
    expect(readEstimate({ minimum: '$100.00', median: '$150.00', maximum: '$300.00' })).toEqual({ minimum: '$100.00', median: '$150.00', maximum: '$300.00' })
  })

  it('links albums to collection releases by artist and title', () => {
    const items = [
      { id: 'a', categoryId: 'musica', title: 'OK Computer', artist: 'Radiohead' },
      { id: 'b', categoryId: 'musica', title: 'Kid A', artist: 'Radiohead', discogsId: 9 },
      { id: 'c', categoryId: 'anime', title: 'OK Computer', artist: 'Radiohead' },
    ] as AnyItem[]
    const releases = [{ id: 77, basic_information: { title: 'OK Computer', artists: [{ name: 'Radiohead (2)' }] } }]
    expect([...matchReleases(items, releases)]).toEqual([['a', 77]])
  })

  it('adds lowest prices per currency', () => {
    const items = [
      { discogsPrice: { value: 10.1, currency: 'USD', forSale: 1, checkedAt: '' } },
      { discogsPrice: { value: 5.2, currency: 'USD', forSale: 1, checkedAt: '' } },
      { discogsPrice: { value: 30, currency: 'EUR', forSale: 1, checkedAt: '' } },
      { discogsPrice: { forSale: 0, checkedAt: '' } },
    ] as AnyItem[]
    expect(totals(items)).toEqual([{ currency: 'EUR', value: 30 }, { currency: 'USD', value: 15.3 }])
  })
})
