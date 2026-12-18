import { describe, expect, it } from 'vitest'
import type { GachaGame, GachaPull } from '../types/gacha'
import { buildRoster, dupeLevel, matchCatalog } from './roster'

let n = 0
const pull = (p: Partial<GachaPull>): GachaPull => ({ id: String(++n), bannerId: 'c', date: '2026-11-0' + (n % 9 + 1), count: 1, rarity: 0, createdAt: n, ...p })
const base = (pulls: GachaPull[], units: GachaGame['units'] = []): GachaGame => ({
  id: 'g', title: 'G', createdAt: 0, pulls, units, dupeNames: { character: 'C', weapon: 'R' },
  banners: [
    { id: 'c', name: 'Character event', hardPity: 90, topRarity: 5, guarantee: true },
    { id: 'w', name: 'Weapon event', hardPity: 80, topRarity: 5, guarantee: true },
  ],
})

describe('roster', () => {
  it('builds entries from named pulls, counting copies and guessing the kind from the banner', () => {
    const g = base([pull({ count: 40 }), pull({ rarity: 5, name: 'Furina' }), pull({ rarity: 4, name: 'Bennett' }), pull({ rarity: 4, name: 'bennett ' }), pull({ bannerId: 'w', rarity: 5, name: 'Splendor of Tranquil Waters' })])
    const r = buildRoster(g)
    expect(r.map((e) => [e.name, e.kind, e.rarity, e.copies])).toEqual([
      ['Furina', 'character', 5, 1],
      ['Bennett', 'character', 4, 2],
      ['Splendor of Tranquil Waters', 'weapon', 5, 1],
    ])
    expect(dupeLevel(g, r[0]).label).toBe('C0')
    expect(dupeLevel(g, r[1]).label).toBe('C1')
    expect(dupeLevel(g, r[2]).label).toBe('R1')
  })

  it('adds stored copies and caps the level, keeping the extras', () => {
    const g = base([pull({ rarity: 4, name: 'Xiangling' })], [{ id: 'u', name: 'Xiangling', kind: 'character', rarity: 4, baseCopies: 7, createdAt: 0 }])
    const e = buildRoster(g)[0]
    expect(e.copies).toBe(8)
    expect(dupeLevel(g, e)).toEqual({ label: 'C6', extra: 1, maxed: true, value: 6, max: 6 })
  })

  it('keeps stored units with no pulls, and drops nothing that has copies', () => {
    const g = base([], [{ id: 'u', name: 'Lisa', kind: 'character', rarity: 4, baseCopies: 1, createdAt: 0 }])
    expect(buildRoster(g).map((e) => e.name)).toEqual(['Lisa'])
  })
})

describe('duplicate scale', () => {
  it('follows the game\'s own range (Arknights potential starts at 1)', () => {
    const g = { ...base([pull({ rarity: 6, name: 'Exusiai' })]), dupeNames: { character: 'P', weapon: 'R' }, dupeScale: { character: { from: 1, max: 6 }, weapon: { from: 1, max: 5 } } }
    const e = buildRoster(g)[0]
    expect(dupeLevel(g, e).label).toBe('P1')
    expect(dupeLevel(g, { ...e, copies: 7 })).toEqual({ label: 'P6', extra: 1, maxed: true, value: 6, max: 6 })
  })
})

describe('matchCatalog', () => {
  const catalog = [
    { id: 'char_174_slbell', name: 'Pramanix', kind: 'character' as const, rarity: 5 },
    { id: 'char_1046_sbell2', name: 'Pramanix the Prerita', kind: 'character' as const, rarity: 6 },
  ]
  const base = { id: 'g', title: 'Arknights', preset: 'arknights', banners: [], pulls: [], createdAt: 0 }

  it('fixes the rarity and the linked unit of an alter saved as the base one', () => {
    const game = { ...base, units: [{ id: 'u', name: 'Pramanix the Prerita', kind: 'character' as const, rarity: 5, baseCopies: 1, sourceId: 'char_174_slbell', info: { source: 'x', fetchedAt: 0, attributes: [], skills: [], dupes: [], lore: [], portrait: 'p.png' }, portrait: 'p.png', createdAt: 0 }] }
    const units = matchCatalog(game, catalog)!
    expect(units[0]).toMatchObject({ rarity: 6, sourceId: 'char_1046_sbell2', info: undefined, portrait: undefined })
  })

  it('leaves a matching roster alone', () => {
    const game = { ...base, units: [{ id: 'u', name: 'Pramanix', kind: 'character' as const, rarity: 5, baseCopies: 1, sourceId: 'char_174_slbell', createdAt: 0 }] }
    expect(matchCatalog(game, catalog)).toBeNull()
    expect(matchCatalog({ ...game, units: [{ ...game.units[0], sourceId: undefined }] }, catalog)![0].sourceId).toBe('char_174_slbell')
  })
})
