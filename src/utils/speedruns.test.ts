import { describe, expect, it } from 'vitest'
import { formatRunTime, groupByGame, mergeRuns, type SpeedrunPb } from './speedruns'

const pb = (id: string, gameId: string, game: string, category: string, seconds: number): SpeedrunPb =>
  ({ id, gameId, game, category, seconds, place: 3, url: `https://speedrun.com/run/${id}` })

describe('speedruns', () => {
  it('formats run times', () => {
    expect(formatRunTime(83.5)).toBe('1:23.500')
    expect(formatRunTime(4000)).toBe('1:06:40')
    expect(formatRunTime(59)).toBe('0:59')
  })

  it('groups by game with the matching title first', () => {
    const games = groupByGame([
      pb('a', 'g1', 'Celeste', 'Any%', 1700),
      pb('b', 'g2', 'Hollow Knight', 'Any%', 3600),
      pb('c', 'g2', 'Hollow Knight', 'True Ending', 5000),
    ], 'Hollow Knight')
    expect(games.map((g) => g.id)).toEqual(['g2', 'g1'])
    expect(games[0].runs).toHaveLength(2)
    expect(games[0].runs[0]).not.toHaveProperty('gameId')
  })

  it('replaces an old PB in the same category and adds new ones', () => {
    const current = [{ id: 'old', category: 'Any%', seconds: 2000 }, { id: 'x', category: '100%', seconds: 9000 }]
    const merged = mergeRuns(current, [{ id: 'new', category: 'Any%', seconds: 1800 }, { id: 'y', category: 'Low%', seconds: 2500 }])
    expect(merged.map((r) => r.id)).toEqual(['new', 'x', 'y'])
  })
})
