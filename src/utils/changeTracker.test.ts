import { describe, expect, it } from 'vitest'
import { ChangeTracker, TOMBSTONE_TTL_MS } from './changeTracker'

const a = { id: 'a', createdAt: 100 }
const b = { id: 'b', createdAt: 200, updatedAt: 250 }

describe('ChangeTracker', () => {
  it('treats the first save as the baseline', () => {
    const t = new ChangeTracker()
    const out = t.track('item', [a, b], 1000)
    expect(out.map((r) => r.updatedAt)).toEqual([100, 250])
    expect(t.deletions(1000)).toEqual([])
  })

  it('stamps only records whose object changed', () => {
    const t = new ChangeTracker()
    t.track('item', [a, b], 1000)
    const edited = { ...a, title: 'new' }
    const out = t.track('item', [edited, b], 2000)
    expect(out.map((r) => r.updatedAt)).toEqual([2000, 250])
    // Unchanged on the next save keeps the stamp.
    expect(t.track('item', [edited, b], 3000).map((r) => r.updatedAt)).toEqual([2000, 250])
  })

  it('records deletions and forgets them when the record comes back', () => {
    const t = new ChangeTracker()
    t.track('item', [a, b], 1000)
    t.track('item', [b], 2000)
    expect(t.deletions(2000)).toEqual([{ kind: 'item', id: 'a', deletedAt: 2000 }])
    t.track('item', [a, b], 3000)
    expect(t.deletions(3000)).toEqual([])
  })

  it('keeps kinds apart and keeps loaded tombstones', () => {
    const t = new ChangeTracker([{ kind: 'artist', id: 'x', deletedAt: 500 }])
    t.track('item', [a], 1000)
    t.track('artist', [], 1000)
    t.track('artist', [], 2000)
    expect(t.deletions(2000)).toEqual([{ kind: 'artist', id: 'x', deletedAt: 500 }])
  })

  it('drops tombstones older than a year', () => {
    const t = new ChangeTracker([{ kind: 'item', id: 'old', deletedAt: 0 }])
    expect(t.deletions(TOMBSTONE_TTL_MS + 1)).toEqual([])
  })
})
