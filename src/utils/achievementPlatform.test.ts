import { describe, expect, it } from 'vitest'
import type { Achievement } from '../types'
import { platformOf, pointsOf, psnRarity, trophyCounts, trophyProgress } from './achievementPlatform'

const a = (over: Partial<Achievement>): Achievement => ({ id: crypto.randomUUID(), name: 'x', ...over })

describe('achievement platforms', () => {
  it('tells the platform apart by where the list came from', () => {
    expect(platformOf([a({ apiName: 'psn:NPWR1@trophy:1' })])).toBe('psn')
    expect(platformOf([a({ apiName: 'xbox:123:1' }), a({ apiName: 'xbox:123:2' })])).toBe('xbox')
    expect(platformOf([a({ apiName: 'ra:42:7' })])).toBe('ra')
    expect(platformOf([a({ apiName: 'ACH_WIN' })])).toBe('steam')
    expect(platformOf([a({})])).toBe('manual')
  })

  it('counts trophies by grade and weighs the progress like PlayStation', () => {
    const list = [
      a({ grade: 'platinum' }),
      a({ grade: 'gold', unlockedAt: '2026-01-01' }),
      a({ grade: 'bronze', unlockedAt: '2026-01-01' }),
      a({ grade: 'bronze' }),
    ]
    expect(trophyCounts(list).bronze).toEqual({ earned: 1, total: 2 })
    expect(trophyCounts(list).platinum).toEqual({ earned: 0, total: 1 })
    expect(trophyProgress(list)).toBe(87)
  })

  it('adds up gamerscore and points', () => {
    const list = [a({ points: 20, unlockedAt: 'x' }), a({ points: 80 }), a({})]
    expect(pointsOf(list)).toEqual({ earned: 20, total: 100 })
    expect(pointsOf([a({})])).toBeNull()
  })

  it('names PlayStation rarity tiers', () => {
    expect(psnRarity(2)).toBe('Ultra Rare')
    expect(psnRarity(10)).toBe('Very Rare')
    expect(psnRarity(30)).toBe('Rare')
    expect(psnRarity(70)).toBe('Common')
  })
})
