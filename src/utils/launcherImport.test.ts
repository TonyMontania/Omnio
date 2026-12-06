import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { findExistingGame, launcherGameToItem, storeLabels, storeOf } from './launcherImport'

describe('launcherImport', () => {
  it('reads the store from a release key', () => {
    expect(storeOf('steam_620')).toMatchObject({ slug: 'steam', id: '620' })
    expect(storeOf('xboxone_ABC')).toMatchObject({ slug: 'xbox', label: 'Xbox' })
    expect(storeOf('weird_1').label).toBe('weird')
    expect(storeLabels({ key: 'k', title: 'x', releaseKeys: ['gog_1', 'steam_2', 'steam_3'] })).toEqual(['GOG', 'Steam'])
  })

  it('turns a launcher game into a Games item', () => {
    const item = launcherGameToItem({
      key: 'gog_1', title: 'The Witcher 3', releaseKeys: ['gog_1', 'steam_292030'], releaseDate: 1431993600,
      rating: 4, minutes: 95, tags: ['RPG'], genres: ['Role-playing'], developers: ['CD PROJEKT RED'],
    }, 1)
    expect(item).toMatchObject({
      categoryId: 'videojuegos', title: 'The Witcher 3', releaseYear: '2015', rating: 4, playTime: '1.6',
      gameStatus: 'played', ownership: 'owned', tags: ['RPG'], genres: ['Role-playing'], devs: ['CD PROJEKT RED'],
    })
    expect(item.storeLinks).toEqual([expect.objectContaining({ store: 'steam', url: 'https://store.steampowered.com/app/292030' })])
    expect(launcherGameToItem({ key: 'a', title: 'Unplayed' }).gameStatus).toBe('backlog')
  })

  it('finds a game already in the library ignoring case and punctuation', () => {
    const items = [{ id: '1', categoryId: 'videojuegos', title: 'The Witcher® 3', createdAt: 0 }] as AnyItem[]
    expect(findExistingGame(items, 'the witcher 3')?.id).toBe('1')
    expect(findExistingGame(items, 'Witcher 2')).toBeUndefined()
  })
})
