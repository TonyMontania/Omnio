export type TrackedKind = 'item' | 'collection' | 'artist' | 'arcadeGame' | 'gachaGame' | 'smartList' | 'playlist' | 'tierList'

export interface Tombstone {
  kind: TrackedKind
  id: string
  deletedAt: number
}

interface Record_ { id: string; updatedAt?: number; createdAt?: number }

export const TOMBSTONE_TTL_MS = 365 * 24 * 60 * 60 * 1000

export class ChangeTracker {
  private last = new Map<TrackedKind, Map<string, object>>()
  private stamps = new Map<string, number>()
  private tombstones: Tombstone[]

  constructor(tombstones: Tombstone[] = []) {
    this.tombstones = tombstones
  }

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

  deletions(now: number): Tombstone[] {
    this.tombstones = this.tombstones.filter((t) => now - t.deletedAt < TOMBSTONE_TTL_MS)
    return this.tombstones
  }
}
