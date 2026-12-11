import { describe, expect, it } from 'vitest'
import { parsePlayers, playStats } from './plays'
import { cleanCollectible, pickCollectible } from './form'
import { formatPrice, parsePrice, totalsByCurrency } from './money'

describe('playStats', () => {
  it('counts plays, time, players and winners', () => {
    const s = playStats([
      { id: '1', date: '2026-01-02', players: ['Ana', 'Leo'], winner: 'Ana', minutes: 45 },
      { id: '2', date: '2026-03-10', players: ['ana', 'Sam'], winner: 'Ana', minutes: 30 },
      { id: '3', date: '2026-02-01', players: ['Leo'] },
    ])
    expect(s.count).toBe(3)
    expect(s.minutes).toBe(75)
    expect(s.last).toBe('2026-03-10')
    expect(s.winners).toEqual([{ name: 'Ana', wins: 2 }])
    expect(s.players[0]).toEqual({ name: 'Ana', plays: 2 })
    expect(s.players.map((p) => p.name)).toEqual(['Ana', 'Leo', 'Sam'])
  })

  it('is empty without plays', () => {
    expect(playStats(undefined)).toEqual({ count: 0, minutes: 0, last: undefined, winners: [], players: [] })
  })
})

describe('parsePlayers', () => {
  it('splits on commas and semicolons and drops repeats', () => {
    expect(parsePlayers('Ana, Leo; ana ,, Sam')).toEqual(['Ana', 'Leo', 'Sam'])
  })
})

describe('collectible form', () => {
  it('picks only collection fields and cleans empty values', () => {
    const picked = pickCollectible({ ownStatus: 'owned', bgDesigners: ['Uwe'], title: 'x' } as never)
    expect(picked).toEqual({ ownStatus: 'owned', bgDesigners: ['Uwe'] })
    expect(cleanCollectible({ shop: '  ', pricePaid: ' 45 ', bgMechanics: [], bgDesigners: ['', 'Uwe'] })).toEqual({ pricePaid: '45', bgDesigners: ['Uwe'] })
  })
})

describe('money', () => {
  it('parses and totals prices per currency', () => {
    expect(parsePrice('45,5')).toBe(45.5)
    expect(parsePrice('abc')).toBeNull()
    const totals = totalsByCurrency([{ value: '10', currency: 'usd', times: 2 }, { value: '5', currency: 'USD' }, { value: '3' }])
    expect(totals.get('USD')).toBe(25)
    expect(totals.get('')).toBe(3)
    expect(formatPrice('12', 'XYZ1')).toBe('12')
    expect(formatPrice(undefined, 'USD')).toBeNull()
  })
})
