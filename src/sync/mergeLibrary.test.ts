import { describe, expect, it } from 'vitest'
import { countChanges, mergeLibraries } from './mergeLibrary'

const rec = (id: string, updatedAt: number, title = id) => ({ id, updatedAt, title })

describe('mergeLibraries', () => {
  it('keeps records from both sides, local order first', () => {
    const out = mergeLibraries({ items: [rec('a', 1), rec('b', 1)] }, { items: [rec('c', 1), rec('a', 1)] })
    expect(out.items.map((r) => r.id)).toEqual(['a', 'b', 'c'])
  })

  it('keeps the copy changed last', () => {
    const phone = { items: [rec('a', 10, 'phone'), rec('b', 5, 'phone')] }
    const pc = { items: [rec('a', 20, 'pc'), rec('b', 1, 'pc')] }
    const out = mergeLibraries(phone, pc)
    expect(out.items).toEqual([rec('a', 20, 'pc'), rec('b', 5, 'phone')])
  })

  it('applies a deletion made after the last change', () => {
    const out = mergeLibraries(
      { items: [rec('a', 10)], deletions: [] },
      { items: [], deletions: [{ kind: 'item', id: 'a', deletedAt: 15 }] },
    )
    expect(out.items).toEqual([])
    expect(out.deletions).toEqual([{ kind: 'item', id: 'a', deletedAt: 15 }])
  })

  it('keeps a record edited after the other side deleted it', () => {
    const out = mergeLibraries(
      { items: [rec('a', 20)] },
      { deletions: [{ kind: 'item', id: 'a', deletedAt: 15 }] },
    )
    expect(out.items).toEqual([rec('a', 20)])
    expect(out.deletions).toEqual([])
  })

  it('matches deletions by kind', () => {
    const out = mergeLibraries(
      { items: [rec('x', 1)], collections: [rec('x', 1)] },
      { deletions: [{ kind: 'collection', id: 'x', deletedAt: 5 }] },
    )
    expect(out.items).toHaveLength(1)
    expect(out.collections).toHaveLength(0)
  })

  it('falls back to createdAt for records saved before change dates existed', () => {
    const out = mergeLibraries(
      { items: [{ id: 'a', createdAt: 3 }] },
      { deletions: [{ kind: 'item', id: 'a', deletedAt: 2 }] },
    )
    expect(out.items).toHaveLength(1)
  })

  it('merges custom orders, the PC winning a shared key', () => {
    const out = mergeLibraries({ customOrders: { a: ['1'], b: ['2'] } }, { customOrders: { b: ['3'] } })
    expect(out.customOrders).toEqual({ a: ['1'], b: ['3'] })
  })

  it('handles an empty side', () => {
    const out = mergeLibraries({}, { items: [rec('a', 1)], playlists: [rec('p', 1)] })
    expect(out.items).toHaveLength(1)
    expect(out.playlists).toHaveLength(1)
    expect(out.artists).toEqual([])
  })
})

describe('countChanges', () => {
  it('counts added, updated and removed records', () => {
    const before = { items: [rec('a', 1), rec('b', 1), rec('c', 1)] }
    const after = mergeLibraries({ items: [rec('a', 1), rec('b', 2), rec('d', 1)] }, {})
    expect(countChanges(before, after)).toEqual({ added: 1, updated: 1, removed: 1 })
  })
})
