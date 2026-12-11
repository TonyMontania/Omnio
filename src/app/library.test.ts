import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { filterAndSort, groupItems, sortFolders, sortOptionsFor } from './library'

const item = (over: Partial<AnyItem>): AnyItem => ({ id: over.title ?? 'x', categoryId: 'videojuegos', title: 'x', createdAt: 0, ...over } as AnyItem)

const games = [
  item({ title: 'Hollow Knight', createdAt: 3, rating: 5, gameStatus: 'completed', tags: ['metroidvania'], releaseYear: '2017' }),
  item({ title: 'Celeste', createdAt: 1, rating: 4.5, gameStatus: 'played', tags: ['platformer'], releaseYear: '2018' }),
  item({ title: 'Hades', createdAt: 2, gameStatus: 'backlog', alternativeTitles: ['ハデス'], releaseYear: '2020' }),
]

const titles = (list: AnyItem[]) => list.map((i) => i.title)

describe('filterAndSort', () => {
  it('searches titles and alternative titles', () => {
    expect(titles(filterAndSort(games, 'hol', [], [], [], [], null))).toEqual(['Hollow Knight'])
    expect(titles(filterAndSort(games, 'ハデス', [], [], [], [], null))).toEqual(['Hades'])
  })

  it('filters by tag, status and minimum rating', () => {
    expect(titles(filterAndSort(games, '', ['platformer'], [], [], [], null))).toEqual(['Celeste'])
    expect(titles(filterAndSort(games, '', [], ['backlog'], [], [], null))).toEqual(['Hades'])
    expect(titles(filterAndSort(games, '', [], [], [], [], null, [], 4.5))).toEqual(['Hollow Knight', 'Celeste'])
  })

  it('sorts by every common mode', () => {
    expect(titles(filterAndSort(games, '', [], [], [], [], 'alpha'))).toEqual(['Celeste', 'Hades', 'Hollow Knight'])
    expect(titles(filterAndSort(games, '', [], [], [], [], 'recent'))).toEqual(['Hollow Knight', 'Hades', 'Celeste'])
    expect(titles(filterAndSort(games, '', [], [], [], [], 'rating'))).toEqual(['Hollow Knight', 'Celeste', 'Hades'])
    expect(titles(filterAndSort(games, '', [], [], [], [], 'yearAsc'))).toEqual(['Hollow Knight', 'Celeste', 'Hades'])
    expect(titles(filterAndSort(games, '', [], [], [], [], 'custom', ['Hades', 'Celeste']))).toEqual(['Hades', 'Celeste', 'Hollow Knight'])
  })
})

describe('groupItems', () => {
  it('groups by decade and puts unknown years last', () => {
    const groups = groupItems([...games, item({ title: 'Mystery' })], 'decade', 'videojuegos')
    expect(groups.map((g) => [g.key, titles(g.list)])).toEqual([
      ['2010', ['Hollow Knight', 'Celeste']],
      ['2020', ['Hades']],
      ['_unknown', ['Mystery']],
    ])
  })

  it('groups ratings from highest to lowest', () => {
    expect(groupItems(games, 'rating', 'videojuegos').map((g) => g.key)).toEqual(['5', '4', '_unknown'])
  })
})

describe('library option helpers', () => {
  it('offers the sorts that fit each library', () => {
    expect(sortOptionsFor('videojuegos', false).map((o) => o.value)).toContain('time')
    expect(sortOptionsFor('musica', false).map((o) => o.value)).toContain('artist')
    expect(sortOptionsFor('libros', false).map((o) => o.value)).toEqual(['recent', 'alpha', 'rating', 'custom', 'saga', 'yearAsc', 'yearDesc'])
  })

  it('sorts folders by name, date or size', () => {
    const folders = [{ name: 'B', createdAt: 2, n: 1 }, { name: 'A', createdAt: 1, n: 5 }]
    expect(sortFolders(folders, 'alpha', (f) => f.n).map((f) => f.name)).toEqual(['A', 'B'])
    expect(sortFolders(folders, 'recent', (f) => f.n).map((f) => f.name)).toEqual(['B', 'A'])
    expect(sortFolders(folders, 'count', (f) => f.n).map((f) => f.name)).toEqual(['A', 'B'])
  })
})
