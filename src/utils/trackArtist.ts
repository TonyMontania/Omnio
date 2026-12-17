const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function withMainArtist(current: string | undefined, main: string): string | undefined {
  const m = main.trim()
  const c = (current ?? '').trim()
  if (!m) return current
  if (!c) return m
  const escaped = norm(m).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'u').test(norm(c))) return current
  return `${m}, ${c}`
}
