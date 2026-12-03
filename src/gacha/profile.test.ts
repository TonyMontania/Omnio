import { describe, expect, it } from 'vitest'
import { applyProfile, readGenshinProfile, readStarRailProfile, readZzzProfile, readZzzTables } from './profile'
import { calendarNotForServer, hasCalendar, onServer, readCalendar } from './calendar'
import { newGachaGame } from './presets'
import { buildRoster } from './roster'
import type { CatalogEntry } from './catalog'

const asia = (y: number, mo: number, d: number, h: number, mi = 0) => Date.UTC(y, mo - 1, d, h - 8, mi)

describe('server times', () => {
  it('moves times on the server\'s clock and keeps the ones that happen at once', () => {
    const reset = asia(2026, 12, 1, 4)
    expect(onServer(reset, 'asia')).toBe(reset)
    expect(onServer(reset, 'america')).toBe(reset + 13 * 3_600_000)
    expect(onServer(reset, 'europe')).toBe(reset + 7 * 3_600_000)
    const end = asia(2026, 12, 15, 14, 59)
    expect(onServer(end, 'america')).toBe(end + 13 * 3_600_000)
    // The version update (11:00 in Asia) is the same moment everywhere.
    const update = asia(2026, 11, 11, 11)
    expect(onServer(update, 'america')).toBe(update)
    expect(onServer(reset, undefined)).toBe(reset)
  })

  it('reads the calendar in the account\'s server times', () => {
    const data = { events: [{ id: 1, name: 'Ev', start_time: asia(2026, 12, 1, 10) / 1000, end_time: asia(2026, 12, 7, 3, 59) / 1000 }] }
    const [na] = readCalendar('genshin', data, 'america')
    expect(na.startAt).toBe(asia(2026, 12, 1, 10) + 13 * 3_600_000)
    expect(na.endAt).toBe(asia(2026, 12, 7, 3, 59) + 13 * 3_600_000)
  })

  it('leaves Arknights servers on their own schedule to entries by hand', () => {
    expect(hasCalendar('arknights', 'global')).toBe(true)
    expect(hasCalendar('arknights', 'jp')).toBe(true)
    expect(hasCalendar('arknights', 'cn')).toBe(false)
    expect(calendarNotForServer('arknights', 'tw')).toBe(true)
    expect(calendarNotForServer('wuwa', 'asia')).toBe(false)
  })
})

const gi: CatalogEntry[] = [
  { id: '10000021', name: 'Amber', kind: 'character', rarity: 4 },
  { id: '10000005-anemo', name: 'Traveler (Anemo)', kind: 'character', rarity: 5 },
]
const giW: CatalogEntry[] = [{ id: '15501', name: 'Skyward Harp', kind: 'weapon', rarity: 5 }]

describe('profiles', () => {
  it('reads Genshin Impact\'s showcase, the Traveler by element', () => {
    const data = {
      avatarInfoList: [
        { avatarId: 10000021, propMap: { 4001: { val: '90' } }, talentIdList: [1, 2, 3], equipList: [{ itemId: 15501, weapon: { level: 90, affixMap: { 115501: 1 } } }] },
        { avatarId: 10000007, skillDepotId: 704, propMap: { 4001: { val: '80' } }, equipList: [] },
      ],
    }
    expect(readGenshinProfile(data, gi, giW)).toEqual([
      { name: 'Amber', kind: 'character', rarity: 4, sourceId: '10000021', level: 90, dupe: 3 },
      { name: 'Skyward Harp', kind: 'weapon', rarity: 5, sourceId: '15501', level: 90, dupe: 2 },
      { name: 'Traveler (Anemo)', kind: 'character', rarity: 5, sourceId: '10000005-anemo', level: 80, dupe: 0 },
    ])
  })

  it('reads Star Rail\'s showcase', () => {
    const data = { detailInfo: { avatarDetailList: [{ avatarId: 1407, level: 80, rank: 2, equipment: { tid: 23040, level: 80, rank: 1 } }] } }
    const out = readStarRailProfile(data, [{ id: '1407', name: 'Castorice', kind: 'character', rarity: 5 }], [{ id: '23040', name: 'Make Farewells More Beautiful', kind: 'weapon', rarity: 5 }])
    expect(out.map((u) => [u.name, u.level, u.dupe])).toEqual([['Castorice', 80, 2], ['Make Farewells More Beautiful', 80, 1]])
  })

  it('reads Zenless Zone Zero\'s showcase with Enka\'s names', () => {
    const tables = readZzzTables(
      { 1011: { Name: 'Avatar_Anby', Rarity: 3 } },
      { 12001: { ItemName: 'Item_W', Rarity: 4 } },
      { en: { Avatar_Anby: 'Anby', Item_W: 'Steel Cushion' } },
    )
    const data = { PlayerInfo: { ShowcaseDetail: { AvatarList: [{ Id: 1011, Level: 60, TalentLevel: 6, Weapon: { Id: 12001, Level: 60, UpgradeLevel: 3 } }] } } }
    expect(readZzzProfile(data, tables)).toEqual([
      { name: 'Anby', kind: 'character', rarity: 4, sourceId: '1011', level: 60, dupe: 6 },
      { name: 'Steel Cushion', kind: 'weapon', rarity: 5, sourceId: '12001', level: 60, dupe: 3 },
    ])
  })

  it('raises copies to the duplicate level shown, never lowers them, and keeps the level', () => {
    const game = newGachaGame('genshin', '')
    const banner = game.banners[0]
    // Three Ambers in the log (C2); the profile shows C1 for her and C4 for Bennett.
    for (let i = 0; i < 3; i++) game.pulls.push({ id: `p${i}`, bannerId: banner.id, date: '2026-12-01', count: 1, rarity: 4, name: 'Amber', createdAt: i })
    const { units, changed } = applyProfile(game, [
      { name: 'Amber', kind: 'character', rarity: 4, level: 90, dupe: 1 },
      { name: 'Bennett', kind: 'character', rarity: 4, level: 80, dupe: 4 },
      { name: 'Favonius Sword', kind: 'weapon', rarity: 4, level: 90, dupe: 2 },
      { name: 'Favonius Sword', kind: 'weapon', rarity: 4, level: 70, dupe: 5 },
    ])
    expect(changed.sort()).toEqual(['Amber', 'Bennett', 'Favonius Sword'])
    const roster = new Map(buildRoster({ ...game, units }).map((e) => [e.name, e]))
    expect(roster.get('Amber')?.copies).toBe(3)
    expect(roster.get('Amber')?.unit?.level).toBe(90)
    expect(roster.get('Bennett')?.copies).toBe(5)
    expect(roster.get('Favonius Sword')?.copies).toBe(5)
    // Read again: nothing changes.
    expect(applyProfile({ ...game, units }, [{ name: 'Bennett', kind: 'character', rarity: 4, level: 80, dupe: 4 }]).changed).toEqual([])
  })
})
