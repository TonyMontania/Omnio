import { describe, expect, it } from 'vitest'
import { availablePulls, bannerNeed, daysUntil, ticketKinds, ticketPulls } from './planner'
import { mergeCalendar, phaseOf, readCalendar, sortEvents } from './calendar'
import { newGachaGame } from './presets'
import { pityOf } from './pity'
import type { GachaGame } from '../types/gacha'

const now = new Date('2026-12-02T15:00')

describe('planner', () => {
  it('turns currency, tickets and daily income into pulls', () => {
    expect(daysUntil('2026-12-12', now)).toBe(10)
    expect(daysUntil('2026-11-01', now)).toBe(0)
    expect(availablePulls({ currency: 3300, tickets: 4, perPull: 160, daily: 90, until: '2026-12-12' }, now)).toEqual({ now: 24, later: 30, days: 10 })
  })

  it('counts the pulls to a sure top pull and to the featured one', () => {
    const game = newGachaGame('genshin', '')
    const char = game.banners.find((b) => b.sourceType === '301')!
    game.pulls.push({ id: 'a', bannerId: char.id, date: '2026-12-01', count: 30, rarity: 0, createdAt: 1 })
    expect(bannerNeed(char, pityOf(game, char))).toEqual({ toTop: 60, toFeatured: 150 })
    game.pulls.push({ id: 'b', bannerId: char.id, date: '2026-12-01', count: 1, rarity: 5, lostFiftyFifty: true, createdAt: 2 })
    expect(bannerNeed(char, pityOf(game, char))).toEqual({ toTop: 90, toFeatured: 90 })
  })

  it('uses the spark where the banner has one', () => {
    const game = newGachaGame('endfield', '')
    const chartered = game.banners.find((b) => b.spark)!
    game.pulls.push({ id: 'a', bannerId: chartered.id, date: '2026-12-01', count: 50, rarity: 0, createdAt: 1 })
    expect(bannerNeed(chartered, pityOf(game, chartered))).toEqual({ toTop: 30, toFeatured: 70 })
    const standard = game.banners.find((b) => b.name === 'Basic headhunting')!
    expect(bannerNeed(standard, pityOf(game, standard)).toFeatured).toBeNull()
  })
})

describe('calendar', () => {
  const data = {
    banners: [
      { banner_type: 'GACHA_TYPE_CHARACTER_UP', agents: [{ name: 'Alice', rarity: 'S' }, { name: 'Piper', rarity: 'A' }], w_engines: [], start_time: 1798776000, end_time: 1799737199 },
      { banner_type: 'GACHA_TYPE_WEAPON_UP', agents: [], w_engines: [{ name: '', rarity: 'S' }], start_time: 1798776000, end_time: 1799737199 },
    ],
    events: [{ id: 5, name: 'Lost in a Theatrical Dream', image_url: 'https://x/e.png', start_time: 1796090400, end_time: 1799697599 }],
    challenges: [{ name: 'Deadly Assault', start_time: 1796155200, end_time: 1797537599 }],
  }

  it('reads banners with their featured top-rarity names, events and challenges', () => {
    const list = readCalendar('zzz', data)
    expect(list.map((e) => [e.kind, e.title, e.featured])).toEqual([
      ['banner', 'Exclusive channel', ['Alice']],
      ['event', 'Lost in a Theatrical Dream', undefined],
      ['challenge', 'Deadly Assault', undefined],
    ])
    expect(list[0].startAt).toBe(1798776000 * 1000)
  })

  it('keeps entries added by hand on refresh and sorts running ones first', () => {
    const game: GachaGame = { ...newGachaGame('zzz', ''), events: [{ id: 'm', title: 'Mine', kind: 'event', manual: true }, { id: 'old', title: 'Old', kind: 'event' }] }
    const merged = mergeCalendar(game, readCalendar('zzz', data))
    expect(merged.map((e) => e.id)).not.toContain('old')
    expect(merged[0].id).toBe('m')
    const at = 1797000000 * 1000
    expect(phaseOf(merged.find((e) => e.kind === 'banner')!, at)).toBe('soon')
    expect(sortEvents(merged, at).map((e) => e.title)).toEqual(['Deadly Assault', 'Lost in a Theatrical Dream', 'Mine', 'Exclusive channel'])
  })
})

describe('tickets', () => {
  it('counts ten-roll permits as ten pulls and keeps banner-bound tickets apart', () => {
    const game = { preset: 'arknights', plan: { currency: 0, tickets: 0, perPull: 600, daily: 0, extra: { ten: 2, kernel: 5, mine: 3 }, custom: [{ id: 'mine', name: 'Event permits', pulls: 1 }] } }
    expect(ticketKinds(game).map((k) => k.id)).toEqual(['ten', 'kernel', 'mine'])
    expect(ticketPulls(game, true)).toBe(20)
    expect(ticketPulls(game, false)).toBe(8)
  })
})
