// Records when each saved record last changed and which records were
// deleted, so two copies of a library (desktop and phone) can later be
// merged record by record without one overwriting the other.
//
// It works at save time instead of at every edit: React state is updated
// immutably, so a record whose object identity differs from the last
// save has changed. Those get `updatedAt = now`; ids that disappeared
// become tombstones, and a tombstone is dropped again if the id comes
// back (undo, restore).

export type TrackedKind = 'item' | 'collection' | 'artist' | 'arcadeGame' | 'gachaGame' | 'smartList' | 'playlist' | 'tierList'

export interface Tombstone {
  kind: TrackedKind
  id: string
  deletedAt: number
}

interface Record_ { id: string; updatedAt?: number; createdAt?: number }

/** Tombstones older than this are dropped; a device offline longer than that resyncs from scratch. */
export const TOMBSTONE_TTL_MS = 365 * 24 * 60 * 60 * 1000

export class ChangeTracker {
  private last = new Map<TrackedKind, Map<string, object>>()
  private stamps = new Map<string, number>()
  private tombstones: Tombstone[]

  constructor(tombstones: Tombstone[] = []) {
    this.tombstones = tombstones
  }

  /**
   * Returns `list` with `updatedAt` on every record, stamping the ones
   * whose object changed since the previous call. The first call for a
   * kind is the baseline: nothing counts as changed or deleted, and
   * records without a date fall back to `createdAt`.
   */
  track<T extends Record_>(kind: TrackedKind, list: T[], now: number): (T & { updatedAt: number })[] {
    const previous = this.last.get(kind)
    const current = new Map<string, object>()
    const out = list.map((record) => {
      current.set(record.id, record)
      const key = `${kind}:${record.id}`
      if (previous && previous.get(record.id) !== record) this.stamps.set(key, now)
      else if (!this.stamps.has(key)) this.stamps.set(key, record.updatedAt ?? record.createdAt ?? now)
      const updatedAt = this.stamps.get(key)!
      return (record.updatedAt === updatedAt ? record : { ...record, updatedAt }) as T & { updatedAt: number }
    })
    if (previous) {
      for (const id of previous.keys()) {
        if (!current.has(id)) {
          this.tombstones = this.tombstones.filter((t) => !(t.kind === kind && t.id === id))
          this.tombstones.push({ kind, id, deletedAt: now })
          this.stamps.delete(`${kind}:${id}`)
        }
      }
    }
    this.tombstones = this.tombstones.filter((t) => !(t.kind === kind && current.has(t.id)))
    this.last.set(kind, current)
    return out
  }

  /** Current tombstones, without the ones past {@link TOMBSTONE_TTL_MS}. */
  deletions(now: number): Tombstone[] {
    this.tombstones = this.tombstones.filter((t) => now - t.deletedAt < TOMBSTONE_TTL_MS)
    return this.tombstones
  }
}
