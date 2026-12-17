export interface PlaylistEntry {
  categoryId: string
  itemId: string
  note?: string
  addedAt: number
}

export interface Playlist {
  id: string
  name: string
  description?: string
  cover?: string
  entries: PlaylistEntry[]
  createdAt: number
  updatedAt?: number
}

export function playlistAdd(p: Playlist, categoryId: string, itemId: string, note?: string): Playlist {
  if (p.entries.some((e) => e.categoryId === categoryId && e.itemId === itemId)) return p
  return {
    ...p,
    entries: [...p.entries, { categoryId, itemId, note, addedAt: Date.now() }],
    updatedAt: Date.now(),
  }
}

export function playlistRemove(p: Playlist, categoryId: string, itemId: string): Playlist {
  const entries = p.entries.filter((e) => !(e.categoryId === categoryId && e.itemId === itemId))
  if (entries.length === p.entries.length) return p
  return { ...p, entries, updatedAt: Date.now() }
}

export function playlistReorder(p: Playlist, from: number, to: number): Playlist {
  const n = p.entries.length
  if (from < 0 || from >= n) return p
  const target = Math.max(0, Math.min(n - 1, to))
  if (target === from) return p
  const entries = p.entries.slice()
  const [moved] = entries.splice(from, 1)
  entries.splice(target, 0, moved)
  return { ...p, entries, updatedAt: Date.now() }
}
