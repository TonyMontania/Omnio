// "Fill all with main artist" on a tracklist: songs with no artist get the
// album's; songs that already list other artists keep them, with the main
// artist added in front unless it's already there.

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
