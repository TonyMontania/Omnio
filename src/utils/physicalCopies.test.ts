import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { copySummary, shelvesByPlatform } from './physicalCopies'

const game = (title: string, platforms: string[], copies: AnyItem['physicalCopies']) =>
  ({ id: title, categoryId: 'videojuegos', title, createdAt: 0, platforms, physicalCopies: copies }) as AnyItem

describe('physicalCopies', () => {
  it('groups copies by console, biggest shelf first', () => {
    const shelves = shelvesByPlatform([
      game('Shadow of the Colossus', ['PS2', 'PS4'], [{ id: 'a', platform: 'PS2', region: 'pal' }, { id: 'b', platform: 'PS4' }]),
      game('Ico', ['PS2'], [{ id: 'c' }]),
      game('Tetris', [], [{ id: 'd' }]),
      { id: 'm', categoryId: 'peliculas', title: 'Not a game', createdAt: 0, physicalCopies: [{ id: 'e' }] } as AnyItem,
    ], 'No console')
    expect(shelves.map((s) => [s.platform, s.entries.length])).toEqual([['PS2', 2], ['No console', 1], ['PS4', 1]])
    expect(shelves[0].entries.map((e) => e.item.title)).toEqual(['Ico', 'Shadow of the Colossus'])
  })

  it('summarises a copy', () => {
    expect(copySummary({ id: 'x', platform: 'SNES', region: 'ntsc-j', completeness: 'cib', condition: 'good' }, (s) => s))
      .toBe('SNES · NTSC-J (Japan) · Complete in box · Good')
    expect(copySummary({ id: 'y' }, (s) => s)).toBe('')
  })
})
