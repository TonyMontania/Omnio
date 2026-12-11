import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { importPatch, matchGame, mergePlays, parseBgStats } from './boardGameImport'

const game = (over: Partial<Item>): Item => ({ id: 'g1', categoryId: 'board_games', title: 'Wingspan', createdAt: 0, ...over } as Item)

describe('matchGame', () => {
  it('matches by BoardGameGeek id, then by title', () => {
    const lib = [game({ id: 'a', title: 'Other', bggId: '266192' }), game({ id: 'b', title: 'Azul' }), { ...game({ id: 'c', title: 'Azul' }), categoryId: 'libros' } as Item]
    expect(matchGame(lib, { title: 'Wingspan', bggId: '266192' })?.id).toBe('a')
    expect(matchGame(lib, { title: 'AZUL!' })?.id).toBe('b')
    expect(matchGame(lib, { title: 'Catan' })).toBeUndefined()
  })
})

describe('mergePlays', () => {
  it('adds only plays not logged yet', () => {
    const current = [{ id: 'x', date: '2026-01-01', players: ['Ana', 'Leo'], minutes: 40 }]
    const merged = mergePlays(current, [
      { id: 'bgg-1', date: '2026-01-01', players: ['leo', 'ana'], minutes: 40 },
      { id: 'bgg-2', date: '2025-12-31', players: ['Ana'] },
      { id: 'x', date: '2027-01-01' },
    ])
    expect(merged.map((p) => p.id)).toEqual(['bgg-2', 'x'])
  })
})

describe('importPatch', () => {
  const row = { key: 'k', title: 'Wingspan', year: '2019', bggId: '266192', status: 'owned' as const, rating: 4, note: 'Great', plays: [{ id: 'p', date: '2026-01-01' }] }

  it('fills a new game', () => {
    expect(importPatch(undefined, row)).toEqual({ bggId: '266192', releaseYear: '2019', rating: 4, ownStatus: 'owned', notes: 'Great', bgPlays: row.plays })
  })

  it('never overwrites what the game already has', () => {
    const patch = importPatch(game({ rating: 2, releaseYear: '2018', ownStatus: 'sold', bgPlays: [{ id: 'p', date: '2026-01-01' }] }), row)
    expect(patch).toEqual({ bggId: '266192' })
  })
})

describe('parseBgStats', () => {
  it('reads games and plays with players and winner', () => {
    const text = JSON.stringify({
      players: [{ id: 1, name: 'Ana' }, { id: 2, name: 'Leo' }],
      games: [{ id: 7, name: 'Azul', bggId: 230802, bggYear: 2017, minPlayerCount: 2, maxPlayerCount: 4, maxPlayTime: 45, rating: 8 }],
      plays: [
        { uuid: 'u1', gameRefId: 7, playDate: '2026-02-03 20:15:00', durationMin: 35, playerScores: [{ playerRefId: 1, winner: false }, { playerRefId: 2, winner: true }] },
        { uuid: 'u2', gameRefId: 99, playDate: '2026-02-04 20:15:00' },
      ],
    })
    const [azul] = parseBgStats(text)
    expect(azul).toMatchObject({ title: 'Azul', bggId: '230802', year: '2017', rating: 4, playersMin: '2', playersMax: '4', playTime: '45', status: 'owned' })
    expect(azul.plays).toEqual([{ id: 'bgstats-u1', date: '2026-02-03', players: ['Ana', 'Leo'], winner: 'Leo', minutes: 35, note: undefined }])
  })

  it('rejects other files', () => {
    expect(() => parseBgStats('{"foo": 1}')).toThrow()
  })
})
