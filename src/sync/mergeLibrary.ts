// Merges two copies of a library (the phone's and the PC's) record by
// record, using the change dates and deletions the change tracker keeps
// (utils/changeTracker.ts):
//
// - a record on both sides keeps the copy changed last;
// - a deletion wins over a record last changed before it, and loses to
//   one changed after it (edited again on the other device);
// - records only one side has are kept, unless the other side deleted them.
//
// Settings are left out: each device keeps its own theme, language, keys.

import type { TrackedKind, Tombstone } from '../utils/changeTracker'

interface SyncRecord { id: string; updatedAt?: number; createdAt?: number }

export interface SyncLibrary {
  items?: SyncRecord[]
  collections?: SyncRecord[]
  artists?: SyncRecord[]
  arcadeGames?: SyncRecord[]
  gachaGames?: SyncRecord[]
  smartLists?: SyncRecord[]
  playlists?: SyncRecord[]
  tierLists?: SyncRecord[]
  customOrders?: Record<string, string[]>
  deletions?: Tombstone[]
}

export type MergedLibrary = Required<SyncLibrary>

const LISTS: [keyof SyncLibrary, TrackedKind][] = [
  ['items', 'item'],
  ['collections', 'collection'],
  ['artists', 'artist'],
  ['arcadeGames', 'arcadeGame'],
  ['gachaGames', 'gachaGame'],
  ['smartLists', 'smartList'],
  ['playlists', 'playlist'],
  ['tierLists', 'tierList'],
]

const changedAt = (r: SyncRecord) => r.updatedAt ?? r.createdAt ?? 0

export function mergeLibraries(local: SyncLibrary, remote: SyncLibrary): MergedLibrary {
  // The latest deletion of each record, from either side.
  const deleted = new Map<string, Tombstone>()
  for (const t of [...(local.deletions ?? []), ...(remote.deletions ?? [])]) {
    const key = `${t.kind}:${t.id}`
    const seen = deleted.get(key)
    if (!seen || t.deletedAt > seen.deletedAt) deleted.set(key, t)
  }

  const out = { customOrders: { ...(local.customOrders ?? {}), ...(remote.customOrders ?? {}) } } as MergedLibrary
  for (const [key, kind] of LISTS) {
    const mine = (local[key] ?? []) as SyncRecord[]
    const theirs = new Map(((remote[key] ?? []) as SyncRecord[]).map((r) => [r.id, r]))
    const merged: SyncRecord[] = []
    const keep = (r: SyncRecord) => {
      const tomb = deleted.get(`${kind}:${r.id}`)
      if (tomb && tomb.deletedAt >= changedAt(r)) return
      deleted.delete(`${kind}:${r.id}`)
      merged.push(r)
    }
    // Local order first, then what only the other side has.
    for (const r of mine) {
      const other = theirs.get(r.id)
      theirs.delete(r.id)
      keep(other && changedAt(other) > changedAt(r) ? other : r)
    }
    for (const r of theirs.values()) keep(r)
    ;(out[key] as SyncRecord[]) = merged
  }
  out.deletions = [...deleted.values()]
  return out
}

/** How many records of each list differ from `before`, for the summary after a sync. */
export function countChanges(before: SyncLibrary, after: MergedLibrary): { added: number; updated: number; removed: number } {
  let added = 0, updated = 0, removed = 0
  for (const [key] of LISTS) {
    const old = new Map(((before[key] ?? []) as SyncRecord[]).map((r) => [r.id, r]))
    const now = after[key] as SyncRecord[]
    for (const r of now) {
      const prev = old.get(r.id)
      if (!prev) added++
      else if (changedAt(prev) !== changedAt(r)) updated++
      old.delete(r.id)
    }
    removed += old.size
  }
  return { added, updated, removed }
}
