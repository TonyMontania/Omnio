import { describe, expect, it } from 'vitest'
import { beforeSoft, pityHistogram, pullsByMonth, topsOf, totalPulls } from './stats'
import { newGachaGame } from './presets'
import { birthdayOf, parseCosts, tally } from './unitInfo'
import { mergeCalendar, readArknightsWiki, readEndfieldWiki, upcomingBirthdays, wikiTime } from './calendar'
import { buildRoster, sortRoster } from './roster'
import type { GachaGame } from '../types/gacha'

function genshin(): GachaGame {
  const game = newGachaGame('genshin', '')
  const char = game.banners.find((b) => b.sourceType === '301')!
  game.pulls.push(
    { id: 'a', bannerId: char.id, date: '2026-10-03', count: 40, rarity: 0, createdAt: 1 },
    { id: 'b', bannerId: char.id, date: '2026-10-03', count: 1, rarity: 5, name: 'Qiqi', lostFiftyFifty: true, createdAt: 2 },
    { id: 'c', bannerId: char.id, date: '2026-11-10', count: 78, rarity: 0, createdAt: 3 },
    { id: 'd', bannerId: char.id, date: '2026-11-10', count: 1, rarity: 5, name: 'Furina', createdAt: 4 },
  )
  return game
}

describe('gacha stats', () => {
  it('lists top pulls with their pity, oldest first', () => {
    const tops = topsOf(genshin())
    expect(tops.map((x) => [x.pull.name, x.at])).toEqual([['Qiqi', 41], ['Furina', 79]])
  })

  it('counts top pulls in pity ranges and before soft pity', () => {
    const tops = topsOf(genshin())
    const hist = pityHistogram(tops)
    expect(hist[0]).toEqual({ from: 1, to: 10, n: 0 })
    expect(hist.find((b) => b.from === 41)?.n).toBe(1)
    expect(hist.find((b) => b.from === 71)?.n).toBe(1)
    expect(hist.at(-1)?.to).toBe(90)
    expect(beforeSoft(tops)).toEqual({ n: 1, of: 2 })
  })

  it('adds pulls up per month, leaving starting points out', () => {
    const game = genshin()
    game.pulls.push({ id: 'e', bannerId: game.banners[0].id, date: '2026-11-01', count: 30, rarity: 0, baseline: true, createdAt: 5 })
    const months = pullsByMonth(game.pulls, 3, new Date(2026, 11, 2))
    expect(months).toEqual([{ key: '2026-10', pulls: 41 }, { key: '2026-11', pulls: 79 }, { key: '2026-12', pulls: 0 }])
    expect(totalPulls(game)).toBe(120)
  })
})

describe('roster sort', () => {
  it('sorts by most recent and by name', () => {
    const game = genshin()
    game.units = [{ id: 'u', name: 'Albedo', kind: 'character', rarity: 5, baseCopies: 0, wanted: true, createdAt: Date.UTC(2026, 0, 1) }]
    const r = buildRoster(game)
    expect(sortRoster(r, 'recent').map((e) => e.name)).toEqual(['Furina', 'Qiqi', 'Albedo'])
    expect(sortRoster(r, 'name').map((e) => e.name)).toEqual(['Albedo', 'Furina', 'Qiqi'])
  })
})

describe('game data helpers', () => {
  it('reads birthdays in the forms the sources use', () => {
    expect(birthdayOf([3, 16])).toBe('03-16')
    expect(birthdayOf('January 4th')).toBe('01-04')
    expect(birthdayOf('16 March')).toBe('03-16')
    expect(birthdayOf('Sept. 9')).toBe('09-09')
    expect(birthdayOf('Unknown')).toBeUndefined()
  })

  it('adds material costs up by name', () => {
    const t = tally()
    parseCosts('Protodisk x8, Pink Bolete x3, T-Creds x1,600', t)
    parseCosts('Protodisk ×2; T-Creds x400', t)
    expect(t.list()).toEqual([
      { name: 'Protodisk', count: 10, icon: undefined },
      { name: 'Pink Bolete', count: 3, icon: undefined },
      { name: 'T-Creds', count: 2000, icon: undefined },
    ])
  })
})

describe('wiki calendars', () => {
  it('reads wiki times in the given offset', () => {
    expect(wikiTime('2026/11/20 10:00', -7)).toBe(Date.UTC(2026, 10, 20, 17))
    expect(wikiTime('2026-11-20', 8)).toBe(Date.UTC(2026, 10, 19, 16))
    expect(wikiTime('soon', 0)).toBeUndefined()
  })

  it('reads Arknights banners and events', () => {
    const banners = '{{Banners cell|name=Limited Headhunting|globalstart=2026/11/20 04:00|globalend=2026/12/04 03:59|operators=[[Exusiai]], [[Lappland]]}}'
    const events = '{{Onup events cell|name=Side Story|globalstart=2026/11/21 10:00|globalend=2026/12/05 03:59}}'
    const out = readArknightsWiki(banners, events)
    expect(out.map((e) => [e.kind, e.title, e.featured])).toEqual([['banner', 'Limited Headhunting', ['Exusiai', 'Lappland']], ['event', 'Side Story', undefined]])
    expect(out[0].startAt).toBe(Date.UTC(2026, 10, 20, 11))
  })

  it('reads Endfield banners, issues and events in the server\'s time', () => {
    const banners = [{ title: { Banner: 'Anvil', RateUpOperator: 'Kay', LimitedOperators: 'Kay;Si', AsiaStartTime: '2026-11-25 04:00:00', AsiaEndTime: '2026-12-23 03:59:59', AmeuStartTime: '2026-11-25 04:00:00', AmeuEndTime: '2026-12-23 16:59:59' } }]
    const issues = [{ title: { Issue: 'Scarlet Claws', RateUpWeapon: 'Lupine Scarlet', IsPermanent: '0', AsiaStartTime: '2026-12-16 04:00:00', AmeuStartTime: '2026-12-16 17:00:00' } }]
    const events = [{ title: { Event: 'Hazard Drill', Type: 'Challenge', AsiaStartTime: '2026-11-22 02:00:00', AsiaEndTime: '2026-12-01 20:00:00' } }]
    const asia = readEndfieldWiki(banners, issues, events, 'asia')
    expect(asia.map((e) => [e.kind, e.title, e.featured])).toEqual([['banner', 'Anvil', ['Kay']], ['banner', 'Scarlet Claws', ['Lupine Scarlet']], ['challenge', 'Hazard Drill', undefined]])
    expect(asia[0].startAt).toBe(Date.UTC(2026, 10, 24, 20))
    expect(asia[2].startAt).toBe(Date.UTC(2026, 10, 22, 2))
    const ameu = readEndfieldWiki(banners, issues, events, 'ameu')
    expect(ameu[0].endAt).toBe(Date.UTC(2026, 11, 23, 21, 59, 59))
  })

  it('finds the art of Arknights banners and events, Global first', () => {
    const banners = '{{Banners cell|type=crossover rerun|name=Sharpened by Flame|globalstart=2026/11/30 08:00:00}}{{Banners cell|type=standard|no=120|name=Standard|globalstart=2026/12/01 08:00:00}}'
    const events = '{{Onup events cell|name=Contingency Contract Obliteration|globalstart=2026/12/10 08:00:00}}{{Onup events cell|name=No Art|globalstart=2026/12/11 08:00:00}}'
    const files = ['EN_Sharpened_by_Flame_Rerun_banner.png', 'Kirin_R_Yato_icon.png', 'EN_Standard_Pool_120_banner.png', 'CN_Contingency_Contract_Obliteration_banner.png', 'EN_Contingency_Contract_Obliteration_banner.png']
    expect(readArknightsWiki(banners, events, files).map((e) => e.image)).toEqual([
      'https://arknights.wiki.gg/images/EN_Sharpened_by_Flame_Rerun_banner.png',
      'https://arknights.wiki.gg/images/EN_Standard_Pool_120_banner.png',
      'https://arknights.wiki.gg/images/EN_Contingency_Contract_Obliteration_banner.png',
      undefined,
    ])
  })

  it('gives Endfield entries the art of their image file', () => {
    const banners = [{ title: { Banner: 'Anvil', Image: 'Anvil banner.png', AsiaStartTime: '2026-11-25 04:00:00' } }]
    const events = [{ title: { Event: 'Drill', Image: '', AsiaStartTime: '2026-11-22 02:00:00' } }]
    const out = readEndfieldWiki(banners, [], events, 'asia', (f) => (f ? `https://x/${f}` : undefined))
    expect(out.map((e) => e.image)).toEqual(['https://x/Anvil banner.png', undefined])
  })

  it('keeps past banners on refresh, for reruns', () => {
    const now = Date.UTC(2026, 11, 1)
    const game = newGachaGame('genshin', '')
    game.events = [
      { id: 'old', title: 'Old banner', kind: 'banner', startAt: now - 100 * 86_400_000, endAt: now - 80 * 86_400_000, featured: ['Qiqi'] },
      { id: 'ev', title: 'Old event', kind: 'event', startAt: now - 100 * 86_400_000, endAt: now - 80 * 86_400_000 },
      { id: 'mine', title: 'Mine', kind: 'event', manual: true },
    ]
    const merged = mergeCalendar(game, [{ id: 'new', title: 'New', kind: 'banner', startAt: now }], now)
    expect(merged.map((e) => e.id)).toEqual(['old', 'mine', 'new'])
  })

  it('lists birthdays coming up, soonest first', () => {
    const now = new Date(2026, 11, 30)
    const list = upcomingBirthdays([
      { name: 'A', key: 'a', birthday: '01-02' },
      { name: 'B', key: 'b', birthday: '12-30' },
      { name: 'C', key: 'c', birthday: '06-01' },
      { name: 'D', key: 'd' },
    ], 7, now)
    expect(list.map((b) => [b.name, b.inDays])).toEqual([['B', 0], ['A', 3]])
  })
})
