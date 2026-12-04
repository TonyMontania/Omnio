import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { orderedParts, ownedPart } from './tmdbCollection'

const parts = [
  { id: 3, title: 'The Return of the King', releaseDate: '2003-12-17' },
  { id: 9, title: 'Untitled Sequel', releaseDate: '' },
  { id: 1, title: 'The Fellowship of the Ring', releaseDate: '2001-12-18' },
]
const movie = (title: string, releaseYear?: string) => ({ id: title, categoryId: 'peliculas', title, releaseYear, createdAt: 0 }) as AnyItem

describe('TMDb collections', () => {
  it('orders by release, undated last', () => {
    expect(orderedParts({ id: 1, name: 'LOTR', parts }).map((p) => p.id)).toEqual([1, 3, 9])
  })

  it('finds the movies you have by title and year', () => {
    const lib = [movie('The Fellowship of the Ring', '2001'), movie('The Return of the King', '1980')]
    expect(ownedPart(parts[2], lib)?.id).toBe('The Fellowship of the Ring')
    // Same name, another film (the 1980 animated one).
    expect(ownedPart(parts[0], lib)).toBeUndefined()
    expect(ownedPart(parts[0], [movie('the return of the king')])).toBeDefined()
  })
})
