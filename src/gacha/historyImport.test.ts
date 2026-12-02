import { describe, expect, it } from 'vitest'
import type { GachaGame } from '../types/gacha'
import { applyHistory, HISTORY_SOURCES, importedSince, manualOnFirstImport, type HistoryRecord } from './historyImport'
import { newGachaGame } from './presets'
import { pityOf } from './pity'

let n = 1000
const rec = (type: string, rank: number, name = 'Debate Club', time = '2026-11-01 10:00:00'): HistoryRecord =>
  ({ id: String(1700000000000000000n + BigInt(++n)), type, name, item: rank >= 5 ? 'Character' : 'Weapon', rank, time })

describe('applyHistory', () => {
  it('fills the matching banners, keeps 4★/5★ with names and groups 3★ into pull counts', () => {
    const game = newGachaGame('genshin', '')
    const records = [
      ...Array.from({ length: 70 }, () => rec('301', 3)),
      rec('301', 4, 'Bennett'),
      ...Array.from({ length: 5 }, () => rec('301', 3)),
      rec('301', 5, 'Qiqi'),
      ...Array.from({ length: 10 }, () => rec('301', 3, 'Cool Steel', '2026-11-02 09:00:00')),
      rec('302', 5, 'Splendor of Tranquil Waters'),
    ]
    const { patch, summary } = applyHistory(game, records, true)
    expect(summary).toEqual({ pulls: 88, tops: 2, minors: 1 })
    const g: GachaGame = { ...game, ...patch }
    const char = g.banners.find((b) => b.sourceType === '301')!
    const state = pityOf(g, char)
    expect(state.tops.map((t) => [t.pull.name, t.at, t.pull.lostFiftyFifty])).toEqual([['Qiqi', 77, true]])
    expect(state).toMatchObject({ pity: 10, guaranteed: true, minors: 1 })
    // 3★ runs are split by day: 70, 5 and 10.
    expect(g.pulls.filter((p) => p.bannerId === char.id && p.rarity === 0).map((p) => p.count)).toEqual([70, 5, 10])
    expect(importedSince(g)['301']).toBe(records[86].id)
  })

  it('only adds what came after the last import', () => {
    const game = newGachaGame('hsr', '')
    const first = [rec('11', 3), rec('11', 3)]
    const g1: GachaGame = { ...game, ...applyHistory(game, first, true).patch }
    const second = [...first, rec('11', 5, 'Kafka')]
    const { patch, summary } = applyHistory(g1, second, true)
    expect(summary.pulls).toBe(1)
    const g2: GachaGame = { ...g1, ...patch }
    const state = pityOf(g2, g2.banners.find((b) => b.sourceType === '11')!)
    expect(state.tops[0]).toMatchObject({ at: 3 })
    expect(state.tops[0].pull.lostFiftyFifty).toBe(false)
  })

  it('reads Zenless Zone Zero ranks (S = 4) and folds rescreenings into their channel', () => {
    const game = newGachaGame('zzz', '')
    const records = [
      ...Array.from({ length: 40 }, () => rec('2', 2)),
      rec('2', 3, 'Anby'),
      rec('2', 4, 'Nekomata'),
      ...Array.from({ length: 30 }, () => rec('102', 2)),
      rec('102', 4, 'Ellen'),
    ]
    const { patch, summary } = applyHistory(game, records, true)
    expect(summary).toEqual({ pulls: 73, tops: 2, minors: 1 })
    const g: GachaGame = { ...game, ...patch }
    const channel = g.banners.find((b) => b.sourceType === '2')!
    const state = pityOf(g, channel)
    expect(state.tops.map((t) => [t.pull.name, t.pull.rarity, t.at, t.pull.lostFiftyFifty])).toEqual([['Nekomata', 5, 42, true], ['Ellen', 5, 31, false]])
    expect(g.banners.some((b) => b.sourceType === '102')).toBe(false)
    expect(importedSince(g, HISTORY_SOURCES.zzz)['102']).toBe(records[records.length - 1].id)
  })

  it('adds banners the preset lacks only when the history has pulls on them', () => {
    const game = newGachaGame('wuwa', '')
    const before = game.banners.length
    const time = (i: number) => `2026-11-0${1 + Math.floor(i / 10)} 10:00:00`
    const recs: HistoryRecord[] = Array.from({ length: 20 }, (_, i) =>
      ({ id: `20261101100000${String(i).padStart(3, '0')}`, type: '5', name: 'Sword', item: 'Weapons', rank: 3, time: time(i) }))
    const g: GachaGame = { ...game, ...applyHistory(game, recs, true).patch }
    expect(g.banners.length).toBe(before + 1)
    expect(g.banners.find((b) => b.sourceType === '5')).toMatchObject({ name: 'Beginner convene', hardPity: 50 })
    expect(g.banners.some((b) => b.sourceType === '6')).toBe(false)
  })

  it('counts entries logged by hand on banners importing for the first time, and can replace them', () => {
    const game = newGachaGame('genshin', '')
    const char = game.banners.find((b) => b.sourceType === '301')!
    game.pulls.push({ id: 'm', bannerId: char.id, date: '2026-11-01', count: 20, rarity: 0, createdAt: 1 })
    expect(manualOnFirstImport(game, { types: [{ type: '301', banner: 'Character event' }], standard: [] })).toBe(1)
    const kept = applyHistory(game, [rec('301', 3)], false).patch.pulls!
    const replaced = applyHistory(game, [rec('301', 3)], true).patch.pulls!
    expect(kept.some((p) => p.id === 'm')).toBe(true)
    expect(replaced.some((p) => p.id === 'm')).toBe(false)
  })
})
