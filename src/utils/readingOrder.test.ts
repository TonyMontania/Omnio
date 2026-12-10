import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { entriesFromArc, entriesFromText, entryLabel, libraryMatch, nextEntry } from './readingOrder'

describe('reading orders', () => {
  it('reads a pasted list', () => {
    const list = entriesFromText('1. Civil War #1\nAmazing Spider-Man 532\n\nFront Line\nX-Factor vol 8')
    expect(list.map(entryLabel)).toEqual(['Civil War #1', 'Amazing Spider-Man #532', 'Front Line', 'X-Factor #8'])
  })

  it('takes a Metron arc in order', () => {
    const list = entriesFromArc([
      { id: 5, number: '1', series: { name: 'Civil War', year_began: 2006 }, image: 'https://x/1.jpg', cover_date: '2006-07-01' },
      { id: 6, number: '532', series: { name: 'The Amazing Spider-Man', year_began: 1999 } },
    ])
    expect(list).toEqual([
      { id: 'm5', series: 'Civil War (2006)', number: '1', cover: 'https://x/1.jpg', date: '2006-07-01' },
      { id: 'm6', series: 'The Amazing Spider-Man (1999)', number: '532', cover: undefined, date: undefined },
    ])
  })

  it('finds the series in the library and the next issue to read', () => {
    const items = [{ id: 'a', categoryId: 'comics_west', title: 'Civil War', createdAt: 0 }] as AnyItem[]
    expect(libraryMatch({ id: 'm5', series: 'Civil War (2006)' }, items)?.id).toBe('a')
    expect(libraryMatch({ id: 'x', series: 'Other' }, items)).toBeUndefined()
    const order = { id: 'o', name: 'Civil War', entries: [{ id: '1', series: 'A' }, { id: '2', series: 'B' }], read: ['1'] }
    expect(nextEntry(order)?.id).toBe('2')
  })
})
