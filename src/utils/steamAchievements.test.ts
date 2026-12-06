import { describe, expect, it } from 'vitest'
import { groupAchievements, mergeSteamAchievements, parseSteamAppId, steamAppIdFromLinks, steamLanguage, type SteamAchievement } from './steamAchievements'

const steam = (apiName: string, name: string, extra: Partial<SteamAchievement> = {}): SteamAchievement =>
  ({ apiName, name, description: `${name} desc`, hidden: false, icon: `${apiName}.jpg`, iconLocked: `${apiName}-gray.jpg`, ...extra })

describe('parseSteamAppId', () => {
  it('reads store, community and bare ids', () => {
    expect(parseSteamAppId('https://store.steampowered.com/app/367520/Hollow_Knight/')).toBe('367520')
    expect(parseSteamAppId('https://steamcommunity.com/stats/367520/achievements/')).toBe('367520')
    expect(parseSteamAppId(' 292030 ')).toBe('292030')
    expect(parseSteamAppId('https://www.gog.com/game/x')).toBeNull()
  })

  it('takes the first Steam link among store links', () => {
    expect(steamAppIdFromLinks([
      { id: '1', store: 'gog', url: 'https://www.gog.com/game/x' },
      { id: '2', store: 'steam', url: 'https://store.steampowered.com/app/10/' },
    ] as never)).toBe('10')
    expect(steamAppIdFromLinks(undefined)).toBeNull()
  })
})

describe('steamLanguage', () => {
  it('maps the app language', () => {
    expect(steamLanguage('es')).toBe('spanish')
    expect(steamLanguage('en')).toBe('english')
    expect(steamLanguage('pt')).toBe('brazilian')
    expect(steamLanguage('fr')).toBe('french')
  })
})

describe('mergeSteamAchievements', () => {
  let n = 0
  const newId = () => `new-${++n}`

  it('keeps unlock dates and ids, matching by internal name then by name', () => {
    const existing = [
      { id: 'a', name: 'Charmed', unlockedAt: '2026-01-02', apiName: 'CHARMED' },
      { id: 'b', name: 'enchanted', unlockedAt: '2026-02-03' },
    ]
    const out = mergeSteamAchievements(existing, [steam('CHARMED', 'Afortunado', { percent: 76.7 }), steam('ENCHANTED', 'Enchanted'), steam('BLESSED', 'Blessed', { hidden: true })], newId)
    expect(out.map((a) => [a.id, a.name, a.unlockedAt])).toEqual([
      ['a', 'Afortunado', '2026-01-02'],
      ['b', 'Enchanted', '2026-02-03'],
      ['new-1', 'Blessed', undefined],
    ])
    expect(out[0].percent).toBe(76.7)
    expect(out[2].hidden).toBe(true)
    expect(out[0].iconLocked).toBe('CHARMED-gray.jpg')
  })

  it('keeps achievements typed in by hand that Steam does not list', () => {
    const out = mergeSteamAchievements([{ id: 'm', name: 'Beat it blindfolded' }], [steam('X', 'X')], newId)
    expect(out.map((a) => a.name)).toEqual(['X', 'Beat it blindfolded'])
  })
})

describe('sections', () => {
  it('keeps a hand-set section unless Steam names one', () => {
    const existing = [{ id: 'a', name: 'A', apiName: 'A', group: 'Phantom Liberty' }, { id: 'b', name: 'B', apiName: 'B', group: 'Old' }]
    const out = mergeSteamAchievements(existing, [steam('A', 'A'), steam('B', 'B', { group: 'Expansion' })], () => 'x')
    expect(out.map((a) => a.group)).toEqual(['Phantom Liberty', 'Expansion'])
  })

  it('puts the base game first, then sections in order of appearance', () => {
    const sections = groupAchievements([
      { id: '1', name: 'Zeta', group: 'DLC 1' },
      { id: '2', name: 'Beta' },
      { id: '3', name: 'Alpha', unlockedAt: '2026-01-01' },
      { id: '4', name: 'Gamma', group: 'DLC 2', unlockedAt: '2026-02-01' },
      { id: '5', name: 'Delta', group: ' DLC 1 ' },
    ])
    expect(sections.map((s) => [s.group, s.items.map((a) => a.name), s.unlocked])).toEqual([
      [null, ['Alpha', 'Beta'], 1],
      ['DLC 1', ['Delta', 'Zeta'], 0],
      ['DLC 2', ['Gamma'], 1],
    ])
  })

  it('leaves out an empty base game', () => {
    expect(groupAchievements([{ id: '1', name: 'A', group: 'X' }]).map((s) => s.group)).toEqual(['X'])
  })
})
