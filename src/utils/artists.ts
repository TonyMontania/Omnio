// Several artists in one text field ("A, B & C feat. D"). Shared by the
// album detail, the tracklist and the library cards so they all split
// the same way.

/**
 * Splits only on separators that mean "several artists": commas,
 * ampersands, feat. / ft. and " x ". Never on "/" or ":", which are
 * common inside one name (AC/DC, 156/Silence, Sunami:Portrayal Of Guilt).
 */
export function splitArtists(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(/\s*(?:,|、|&|\bfeat\.?|\bft\.?|\sx\s)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean)
}

/**
 * An album's artists, as the editor keeps them: one per comma. Band names
 * with "&" ("Simon & Garfunkel") stay whole.
 */
export function albumArtists(raw: string | undefined): string[] {
  return (raw ?? '').split(/\s*[,、]\s*/).map((p) => p.trim()).filter(Boolean)
}

/** "A, B, C, D" → "A, B +2"; up to `keep` names as they are. */
export function shortArtists(raw: string | undefined, keep = 2): string {
  const parts = albumArtists(raw)
  if (parts.length <= keep + 1) return (raw ?? '').trim()
  return `${parts.slice(0, keep).join(', ')} +${parts.length - keep}`
}
