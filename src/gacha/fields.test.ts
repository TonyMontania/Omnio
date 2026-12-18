import { describe, expect, it } from 'vitest'
import { walletOf } from './fields'

describe('walletOf', () => {
  it('sums the currency, the main tickets and the general ones into pulls', () => {
    const game = { id: 'g', title: 'Arknights', preset: 'arknights', banners: [], pulls: [], createdAt: 0, plan: { currency: 1800, tickets: 4, perPull: 600, daily: 0, extra: { ten: 1, kernel: 2 } } }
    expect(walletOf(game)).toEqual({ currency: 1800, currencyName: 'Orundum', tickets: 16, ticketName: 'Headhunting Permits', available: 17 })
  })

  it('has nothing to show before the planner is used', () => {
    expect(walletOf({ id: 'g', title: 'X', banners: [], pulls: [], createdAt: 0 })).toBeNull()
  })
})
