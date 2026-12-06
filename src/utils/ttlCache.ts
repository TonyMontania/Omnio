// A small expiring cache in localStorage for answers from online
// services: one storage key, entries by name, the newest few kept.

export interface TtlCache<T> {
  get: (key: string, now?: number) => { value: T } | undefined
  set: (key: string, value: T, now?: number) => void
}

export function ttlCache<T>(storageKey: string, ttlMs: number, max = 40): TtlCache<T> {
  type Entries = Record<string, { at: number; value: T }>
  const read = (): Entries => {
    try {
      const v = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as unknown
      return v && typeof v === 'object' ? v as Entries : {}
    } catch {
      return {}
    }
  }
  return {
    get: (key, now = Date.now()) => {
      const hit = read()[key]
      return hit && now - hit.at < ttlMs ? { value: hit.value } : undefined
    },
    set: (key, value, now = Date.now()) => {
      const all = read()
      all[key] = { at: now, value }
      const keep = Object.entries(all).filter(([, e]) => now - e.at < ttlMs).sort((a, b) => b[1].at - a[1].at).slice(0, max)
      try { localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(keep))) } catch { /* storage full: skip caching */ }
    },
  }
}
