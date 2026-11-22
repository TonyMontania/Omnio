import { describe, expect, it } from 'vitest'
import { achievementsChanged, applyRaUnlocks, applySteamUnlocks, hasRaAccount, hasSteamAccount, parseRaGameId, raGameIdFrom } from './achievementSync'

describe('applySteamUnlocks', () => {
  it('sets the exact unlock time and keeps dates Steam does not confirm', () => {
    const list = [
      { id: '1', name: 'A', apiName: 'A' },
      { id: '2', name: 'B', apiName: 'B', unlockedAt: '2025-01-01' },
      { id: '3', name: 'C', apiName: 'C' },
    ]
    const out = applySteamUnlocks(list, [
      { apiName: 'A', achieved: true, unlockTime: 1700000000 },
      { apiName: 'B', achieved: false, unlockTime: 0 },
      { apiName: 'C', achieved: false, unlockTime: 0 },
    ])
    expect(out[0].unlockedAt).toBe('2023-11-14T22:13:20.000Z')
    expect(out[1].unlockedAt).toBe('2025-01-01')
    expect(out[2].unlockedAt).toBeUndefined()
    expect(out[2]).toBe(list[2])
  })
})

describe('RetroAchievements', () => {
  it('reads game ids from URLs and imported lists', () => {
    expect(parseRaGameId('https://retroachievements.org/game/1446')).toBe('1446')
    expect(parseRaGameId('228')).toBe('228')
    expect(parseRaGameId('https://example.com')).toBeNull()
    expect(raGameIdFrom([{ id: 'x', name: 'X' }, { id: 'y', name: 'Y', apiName: 'ra:1446:9' }])).toBe('1446')
    expect(raGameIdFrom([{ id: 'x', name: 'X', apiName: 'CHARMED' }])).toBeNull()
  })

  it('copies unlock dates from the fetched list', () => {
    const out = applyRaUnlocks([{ id: '1', name: 'A', apiName: 'ra:1:1' }, { id: '2', name: 'B', apiName: 'ra:1:2' }], [
      { apiName: 'ra:1:1', name: 'A', description: '', hidden: false, icon: null, iconLocked: null, unlockedAt: '2024-03-02T18:04:11Z' },
      { apiName: 'ra:1:2', name: 'B', description: '', hidden: false, icon: null, iconLocked: null, unlockedAt: null },
    ])
    expect(out.map((a) => a.unlockedAt)).toEqual(['2024-03-02T18:04:11Z', undefined])
  })
})

describe('accounts and changes', () => {
  it('needs both fields of an account', () => {
    expect(hasSteamAccount({ steamApiKey: 'k', steamProfile: ' ' })).toBe(false)
    expect(hasSteamAccount({ steamApiKey: 'k', steamProfile: 'me' })).toBe(true)
    expect(hasRaAccount({ raUsername: 'me', raApiKey: 'k' })).toBe(true)
  })

  it('notices a new unlock', () => {
    const a = [{ id: '1', name: 'A' }]
    expect(achievementsChanged(a, [{ id: '1', name: 'A' }])).toBe(false)
    expect(achievementsChanged(a, [{ id: '1', name: 'A', unlockedAt: '2026-01-01' }])).toBe(true)
  })
})
