import { describe, expect, it } from 'vitest'
import { fitLevel, levelCap, phaseOf, progressOf } from './progress'

describe('progress', () => {
  it('uses the operator caps of each rarity', () => {
    const p = progressOf({ preset: 'arknights' }, 6)!
    expect(p.phase).toBe('Elite')
    expect(levelCap(p, 2)).toBe(90)
    expect(levelCap(progressOf({ preset: 'arknights' }, 3)!, 1)).toBe(55)
  })

  it('reads the phase from the saved one, or guesses it from the level', () => {
    const p = progressOf({ preset: 'genshin' }, 5)!
    expect(phaseOf(p, { elite: 3 })).toBe(3)
    expect(phaseOf(p, { level: 72 })).toBe(5)
    expect(phaseOf(p, undefined)).toBe(0)
  })

  it('keeps the level inside the cap of the phase', () => {
    const p = progressOf({ preset: 'endfield' }, 6)!
    expect(fitLevel(p, 1, 70)).toBe(40)
    expect(fitLevel(p, 4, 0)).toBe(1)
  })

  it('has nothing for games without phases', () => {
    expect(progressOf({ preset: 'nikke' }, 3)).toBeNull()
  })
})
