import { describe, expect, it } from 'vitest'
import { readUigf, writeUigf } from './uigf'
import { applyHistory } from './historyImport'
import { newGachaGame } from './presets'
import { pityOf } from './pity'
import type { GachaGame } from '../types/gacha'

const rec = (id: string, type: string, rank: string, name = 'Cool Steel', extra: Record<string, string> = {}) =>
  ({ id, gacha_type: type, rank_type: rank, name, item_type: rank === '5' ? 'Character' : 'Weapon', time: '2026-11-01 10:00:00', count: '1', item_id: '', ...extra })

describe('UIGF files', () => {
  it('reads a v4 file, folding the second character banner into the first', () => {
    const file = {
      info: { version: 'v4.0' },
      hk4e: [{ uid: '700000001', list: [rec('1700000000000000001', '400', '3', 'Cool Steel', { uigf_gacha_type: '301' }), rec('1700000000000000002', '400', '5', 'Qiqi')] }],
    }
    const r = readUigf('genshin', file)
    expect('records' in r && r.records.map((x) => [x.type, x.rank, x.name])).toEqual([['301', 3, 'Cool Steel'], ['301', 5, 'Qiqi']])
    expect('uid' in r && r.uid).toBe('700000001')
  })

  it('reads SRGF and refuses a file for another game', () => {
    const srgf = { info: { uid: '1', srgf_version: 'v1.0' }, list: [rec('1', '11', '5', 'Kafka')] }
    expect('records' in readUigf('hsr', srgf)).toBe(true)
    expect(readUigf('genshin', srgf)).toEqual({ error: 'This file is for another game.' })
    expect(readUigf('zzz', { info: {}, hk4e: [] })).toEqual({ error: 'No pulls for this game in the file.' })
  })

  it('reads 2001-style Zenless Zone Zero types as their channel', () => {
    const r = readUigf('zzz', { nap: [{ uid: '1', list: [rec('1', '2001', '4', 'Ellen')] }] })
    expect('records' in r && r.records[0].type).toBe('2')
  })

  it('writes the log so reading it back gives the same pity', () => {
    const game = newGachaGame('genshin', '')
    const char = game.banners.find((b) => b.sourceType === '301')!
    game.pulls.push(
      { id: 'a', bannerId: char.id, date: '2026-11-01', count: 40, rarity: 0, createdAt: 1_700_000_000_000 },
      { id: 'b', bannerId: char.id, date: '2026-11-01', count: 1, rarity: 5, name: 'Qiqi', lostFiftyFifty: true, createdAt: 1_700_000_000_001 },
      { id: 'c', bannerId: char.id, date: '2026-11-02', count: 5, rarity: 0, createdAt: 1_700_000_000_002 },
    )
    const file = writeUigf(game, '0.6.0')
    const back = readUigf('genshin', file)
    if (!('records' in back)) throw new Error(back.error)
    expect(back.records).toHaveLength(46)
    const fresh = newGachaGame('genshin', '')
    const g: GachaGame = { ...fresh, ...applyHistory(fresh, back.records, true).patch }
    const state = pityOf(g, g.banners.find((b) => b.sourceType === '301')!)
    expect(state).toMatchObject({ pity: 5, guaranteed: true })
    expect(state.tops.map((x) => [x.pull.name, x.at])).toEqual([['Qiqi', 41]])
  })
})
