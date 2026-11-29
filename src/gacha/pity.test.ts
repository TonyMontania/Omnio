import { describe, expect, it } from 'vitest'
import type { GachaBanner, GachaGame, GachaPull } from '../types/gacha'
import { averagePity, pityOf, pullsLeft, sparkLeft } from './pity'

const banner: GachaBanner = { id: 'b', name: 'Character event', hardPity: 90, softPity: 74, topRarity: 5, guarantee: true, minorPity: 10 }
let n = 0
const pull = (p: Partial<GachaPull>): GachaPull => ({ id: String(++n), bannerId: 'b', date: '2026-11-29', count: 1, rarity: 0, createdAt: n, ...p })
const game = (pulls: GachaPull[]): GachaGame => ({ id: 'g', title: 'G', banners: [banner], pulls, createdAt: 0 })

describe('pityOf', () => {
  it('counts plain pulls toward both pities', () => {
    const s = pityOf(game([pull({ count: 10 }), pull({ count: 3 })]), banner)
    expect(s).toMatchObject({ pity: 13, minorPity: 13, total: 13, guaranteed: false })
    expect(pullsLeft(banner, s)).toBe(77)
  })

  it('a second-tier pull resets only its own pity', () => {
    const s = pityOf(game([pull({ count: 8 }), pull({ rarity: 4 }), pull({ count: 2 })]), banner)
    expect(s).toMatchObject({ pity: 11, minorPity: 2, minors: 1 })
  })

  it('a top pull records its pity, resets both, and a lost 50/50 guarantees the next', () => {
    const s = pityOf(game([pull({ count: 70 }), pull({ rarity: 5, name: 'Qiqi', lostFiftyFifty: true }), pull({ count: 5 })]), banner)
    expect(s.tops.map((x) => x.at)).toEqual([71])
    expect(s).toMatchObject({ pity: 5, minorPity: 5, guaranteed: true, total: 76 })
    const won = pityOf(game([...game([]).pulls, pull({ count: 20 }), pull({ rarity: 5 })]), banner)
    expect(won.guaranteed).toBe(false)
  })

  it('a starting point sets pity and guarantee without counting as pulls', () => {
    const s = pityOf(game([pull({ baseline: true, count: 40, guaranteed: true }), pull({ count: 10 })]), banner)
    expect(s).toMatchObject({ pity: 50, guaranteed: true, total: 10 })
  })

  it('averages the pity of top pulls', () => {
    const s = pityOf(game([pull({ count: 59 }), pull({ rarity: 5 }), pull({ count: 79 }), pull({ rarity: 5 })]), banner)
    expect(averagePity(s)).toBe(70)
    expect(averagePity(pityOf(game([]), banner))).toBeUndefined()
  })
})

describe('runs of a banner', () => {
  const limited: GachaBanner = { id: 'b', name: 'Limited headhunting', hardPity: 99, softPity: 51, topRarity: 6, guarantee: false, spark: 300, pityCarries: false }
  it('a new run resets the spark, and the pity when it doesn\'t carry', () => {
    const g = game([pull({ count: 40 }), pull({ count: 0, bannerStart: true }), pull({ count: 25 })])
    const s = pityOf(g, limited)
    expect(s).toMatchObject({ pity: 25, sinceStart: 25, total: 65 })
    expect(sparkLeft(limited, s)).toBe(275)
    const carries = pityOf(g, { ...limited, pityCarries: undefined })
    expect(carries).toMatchObject({ pity: 65, sinceStart: 25 })
    expect(sparkLeft({ ...limited, spark: undefined }, s)).toBeUndefined()
  })
})
