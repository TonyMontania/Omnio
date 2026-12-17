export function splitArtists(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(/\s*(?:,|、|&|\bfeat\.?|\bft\.?|\sx\s)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean)
}

export function albumArtists(raw: string | undefined): string[] {
  return (raw ?? '').split(/\s*[,、]\s*/).map((p) => p.trim()).filter(Boolean)
}

export function shortArtists(raw: string | undefined, keep = 2): string {
  const parts = albumArtists(raw)
  if (parts.length <= keep + 1) return (raw ?? '').trim()
  return `${parts.slice(0, keep).join(', ')} +${parts.length - keep}`
}
