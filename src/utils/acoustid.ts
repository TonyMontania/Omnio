// Picks the album a folder holds from AcoustID's answers for a few of
// its songs: the MusicBrainz album most of them belong to. Studio albums
// win over compilations and live releases that share the same songs.

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

export interface RecognizedAlbum {
  mbid: string
  title: string
  artist: string
  year?: string
  /** Share of the sampled songs that belong to it, 0 to 1. */
  agreement: number
}

/** Songs that also appear on a compilation or a live album count for less there. */
function weightOf(group: Json): number {
  const secondary = list(group.secondarytypes).map(String)
  if (secondary.length) return 0.4
  return group.type === 'Album' ? 1 : 0.7
}

function artistOf(group: Json): string {
  return list(group.artists).map((a) => {
    const x = obj(a)
    return `${x.name ?? ''}${typeof x.joinphrase === 'string' ? x.joinphrase : ''}`
  }).join('').trim()
}

function yearOf(group: Json): string | undefined {
  const years = list(group.releases).map((r) => obj(obj(r).date).year).filter((y): y is number => typeof y === 'number')
  return years.length ? String(Math.min(...years)) : undefined
}

export function pickAlbum(answers: unknown[]): RecognizedAlbum | null {
  const tally = new Map<string, { group: Json; points: number; songs: number }>()
  for (const answer of answers) {
    const best = new Map<string, { group: Json; score: number }>()
    for (const result of list(obj(answer).results)) {
      const score = Number(obj(result).score) || 0
      for (const rec of list(obj(result).recordings)) {
        for (const g of list(obj(rec).releasegroups)) {
          const group = obj(g)
          const id = typeof group.id === 'string' ? group.id : ''
          if (!id || !group.title) continue
          if ((best.get(id)?.score ?? -1) < score) best.set(id, { group, score })
        }
      }
    }
    for (const [id, { group, score }] of best) {
      const t = tally.get(id) ?? { group, points: 0, songs: 0 }
      t.points += score * weightOf(group)
      t.songs += 1
      tally.set(id, t)
    }
  }
  const top = [...tally.entries()].sort((a, b) => b[1].points - a[1].points)[0]
  if (!top) return null
  const [mbid, { group, songs }] = top
  return { mbid, title: String(group.title), artist: artistOf(group), year: yearOf(group), agreement: songs / Math.max(answers.length, 1) }
}
