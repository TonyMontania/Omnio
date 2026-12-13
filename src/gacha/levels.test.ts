import { describe, expect, it } from 'vitest'
import { newGachaGame, presetUpdate } from './presets'
import { clampPlayerLevel, skillCap, skillKey, skillLevel, withSkillLevel } from './levels'
import { buildRoster, dupeLevel, shardsToTop, starState } from './roster'
import type { GachaGame, GachaUnit } from '../types/gacha'

const unit = (over: Partial<GachaUnit> = {}): GachaUnit => ({ id: 'u', name: 'Yuria', kind: 'character', rarity: 2, baseCopies: 1, createdAt: 0, ...over })

describe('stars with shards', () => {
  const game = newGachaGame('makedrama', '')

  it('comes with Make Drama, not with games that count copies', () => {
    expect(game.starScale).toEqual({ max: 5, shard: 'Memories', costs: [30, 80, 120, 140] })
    expect(newGachaGame('genshin', '').starScale).toBeUndefined()
  })

  it('starts at the rarity, shows the star level and what the next star takes', () => {
    const g: GachaGame = { ...game, units: [unit({ shards: 50 })] }
    const e = buildRoster(g)[0]
    expect(starState(g, e)).toMatchObject({ stars: 2, from: 2, need: 80, shards: 50, maxed: false })
    expect(dupeLevel(g, e).label).toBe('★2')
    // 80 + 120 + 140 to reach 5★, less the 50 on hand.
    expect(shardsToTop(g, starState(g, e)!)).toBe(290)
  })

  it('stops at the top', () => {
    const g: GachaGame = { ...game, units: [unit({ stars: 9 })] }
    const e = buildRoster(g)[0]
    expect(starState(g, e)).toMatchObject({ stars: 5, need: undefined, maxed: true })
    expect(dupeLevel(g, e).maxed).toBe(true)
  })

  it('is added once to a Make Drama game from before', () => {
    const old: GachaGame = { ...game, starScale: undefined, skillRange: undefined, presetRev: 2 }
    expect(presetUpdate(old)).toMatchObject({ presetRev: 3, starScale: game.starScale, skillRange: { min: 1, max: 10 } })
    expect(presetUpdate({ ...old, presetRev: 3 })).toBeNull()
  })
})

describe('skill levels', () => {
  it('skips skills that do not level and caps the Burst at 5 in Make Drama', () => {
    const g = newGachaGame('makedrama', '')
    expect(skillCap(g, { kind: 'Passive' })).toBeNull()
    expect(skillCap(g, { kind: 'Normal Attack' })).toBeNull()
    expect(skillCap(g, { kind: 'Skill' })).toBe(10)
    expect(skillCap(g, { kind: 'Ultimate' })).toBe(5)
  })

  it('keeps levels inside the range and stores only what is above the lowest', () => {
    const g = newGachaGame('genshin', '')
    const s = { kind: 'Elemental Skill', name: 'Frostgnaw' }
    const u = unit()
    expect(skillLevel(g, u, s)).toBe(1)
    const levels = withSkillLevel(g, u, s, 14)
    expect(levels).toEqual({ Frostgnaw: 10 })
    expect(withSkillLevel(g, { ...u, skillLevels: levels }, s, 1)).toBeUndefined()
  })

  it('levels a whole kind together in Zenless Zone Zero', () => {
    const g = newGachaGame('zzz', '')
    expect(skillKey(g, { kind: 'Basic Attack', name: 'Dash' })).toBe('Basic Attack')
    expect(skillCap(g, { kind: 'Core Skill' })).toBe(7)
  })

  it('has no levels when the game sets no range', () => {
    expect(skillCap(newGachaGame(null, 'Mine'), { kind: 'Skill' })).toBeNull()
  })
})

describe('player level', () => {
  it('stops at the cap where the game has one, and has none otherwise', () => {
    expect(newGachaGame('genshin', '').playerLevelMax).toBe(60)
    expect(newGachaGame('nikke', '').playerLevelMax).toBeUndefined()
    expect(clampPlayerLevel({ playerLevelMax: 60 }, '75')).toBe(60)
    expect(clampPlayerLevel({}, '480')).toBe(480)
    expect(clampPlayerLevel({}, '')).toBeUndefined()
  })
})
