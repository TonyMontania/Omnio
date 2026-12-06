import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { applyPrices, dealQuery, dropMessages, dueForPriceCheck, PRICE_CHECK_MS } from './priceWatch'

const game = (over: Partial<AnyItem>): AnyItem => ({ id: over.id ?? 'g', categoryId: 'videojuegos', title: 'Hades', createdAt: 0, ...over } as AnyItem)
const NOW = 10 * PRICE_CHECK_MS

describe('dueForPriceCheck', () => {
  it('takes wishlist games with no price or an old one, oldest first', () => {
    const items = [
      game({ id: 'a', wishlist: true, priceWatch: { price: 5, currency: 'USD', checkedAt: NOW - 1000 } }),
      game({ id: 'b', wishlist: true, priceWatch: { price: 5, currency: 'USD', checkedAt: NOW - PRICE_CHECK_MS - 5 } }),
      game({ id: 'c', wishlist: true }),
      game({ id: 'd' }),
      { ...game({ id: 'e', wishlist: true }), categoryId: 'peliculas' } as AnyItem,
    ]
    expect(dueForPriceCheck(items, NOW).map((g) => g.id)).toEqual(['c', 'b'])
  })
})

describe('dealQuery', () => {
  it('sends the Steam app id from a store link', () => {
    const g = game({ storeLinks: [{ id: 's', store: 'steam', url: 'https://store.steampowered.com/app/1145360/Hades/' }] })
    expect(dealQuery(g)).toEqual({ title: 'Hades', steamAppId: '1145360' })
    expect(dealQuery(game({}))).toEqual({ title: 'Hades', steamAppId: undefined })
  })
})

describe('applyPrices', () => {
  const before = { price: 20, currency: 'USD', checkedAt: 1 }

  it('stores the new price and reports a drop in the same currency', () => {
    const g = game({ id: 'a', wishlist: true, priceWatch: before })
    const { patches, drops } = applyPrices([g], [{ price: 12.5, regular: 25, cut: 50, currency: 'USD', shop: 'Steam' }], NOW)
    expect(patches[0].patch.priceWatch).toMatchObject({ price: 12.5, checkedAt: NOW, shop: 'Steam' })
    expect(drops.map((d) => d.after.price)).toEqual([12.5])
  })

  it('does not report a drop the first time, when it goes up, or across currencies', () => {
    const first = applyPrices([game({ wishlist: true })], [{ price: 3, currency: 'USD' }], NOW)
    const up = applyPrices([game({ wishlist: true, priceWatch: before })], [{ price: 30, currency: 'USD' }], NOW)
    const other = applyPrices([game({ wishlist: true, priceWatch: before })], [{ price: 10, currency: 'ARS' }], NOW)
    expect([first.drops, up.drops, other.drops]).toEqual([[], [], []])
  })

  it('keeps the old price with the new date when nothing is found', () => {
    const { patches, drops } = applyPrices([game({ wishlist: true, priceWatch: before })], [null], NOW)
    expect(patches[0].patch.priceWatch).toEqual({ ...before, checkedAt: NOW })
    expect(drops).toEqual([])
  })

  it('leaves games without a result alone when the list came back short', () => {
    expect(applyPrices([game({ wishlist: true })], [], NOW).patches).toEqual([])
  })
})

describe('dropMessages', () => {
  it('groups more than three drops into one notification', () => {
    const d = (id: string) => ({ id, title: id, before: { price: 10, currency: 'USD', checkedAt: 0 }, after: { price: 5, currency: 'USD', checkedAt: 1 } })
    expect(dropMessages([d('a'), d('b')])).toHaveLength(2)
    expect(dropMessages([d('a'), d('b'), d('c'), d('d')])).toHaveLength(1)
  })
})
