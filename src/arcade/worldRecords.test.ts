import { describe, expect, it } from 'vitest'
import type { ArcadeGame } from '../types/arcade'
import { bestByCell, hasRecords, parseRecords, recordFor } from './worldRecords'

const raw = [
  { category: { game: 'MoF', shot: 'ReimuB', difficulty: 'Lunatic' }, player: 'A', date: '2020-01-01', score: 2000, video: 'https://youtu.be/x' },
  { category: { game: 'MoF', shot: 'ReimuB', difficulty: 'Lunatic' }, player: 'Old', score: 1500, video: null },
  { category: { game: 'IN', shot: 'Ghost Team', difficulty: 'Lunatic' }, player: 'B', score: 9000 },
  { category: { game: 'LoLK', shot: 'Reimu', difficulty: 'Extra' }, player: 'C', score: 777 },
  { broken: true },
]
const game = (abbreviation: string): ArcadeGame => ({ id: 'g', title: 'x', type: 'grid', abbreviation, createdAt: 0, runs: [] })

describe('world records', () => {
  const records = parseRecords(raw)

  it('reads the list and drops broken rows', () => {
    expect(records).toHaveLength(4)
    expect(records[1].video).toBeUndefined()
    expect(parseRecords({ detail: 'nope' })).toEqual([])
  })

  it('matches each cell', () => {
    expect(recordFor(records, game('MoF'), 'Reimu B', 'Lunatic')).toMatchObject({ player: 'A', score: 2000 })
    expect(recordFor(records, game('MoF'), 'Reimu A', 'Lunatic')).toBeUndefined()
    expect(recordFor(records, game('IN'), 'Netherworld Team', 'Lunatic B')).toMatchObject({ score: 9000 })
    expect(recordFor(records, game('LoLK'), 'Reimu Legacy', 'Extra')).toMatchObject({ score: 777 })
    expect(recordFor(parseRecords([{ category: { game: 'GFW', shot: 'A1', difficulty: 'Extra' }, player: 'D', score: 5 }]), game('GFW'), 'Extra', 'Normal')).toMatchObject({ score: 5 })
    expect(hasRecords(records, game('mof'))).toBe(true)
    expect(hasRecords(records, game('DDC'))).toBe(false)
    expect(hasRecords(records, game(''))).toBe(false)
  })

  it('keeps your best per cell', () => {
    const g = { ...game('MoF'), runs: [
      { id: '1', date: 'd', character: 'Reimu B', difficulty: 'Lunatic', score: 10, flags: [] },
      { id: '2', date: 'd', character: 'Reimu B', difficulty: 'Lunatic', score: 30, flags: [] },
      { id: '3', date: 'd', character: 'Reimu B', difficulty: 'Lunatic', flags: [] },
    ] } as ArcadeGame
    expect(bestByCell(g).get('Reimu B||Lunatic')).toBe(30)
  })
})
