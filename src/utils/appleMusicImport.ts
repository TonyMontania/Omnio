// Apple Music library → Music albums. Two files work:
//  - "Library.xml" from the Music app or iTunes (File → Library →
//    Export Library), an Apple property list with every track.
//  - "Apple Music Library Tracks.json" from Apple's data request
//    (privacy.apple.com), inside the Apple Media Services folder.
// Songs are grouped into albums with their tracklist, year, genres,
// play counts and album rating. Videos, podcasts and audiobooks are left out.

import type { Track } from '../types'

export interface AppleTrack {
  name: string
  artist?: string
  albumArtist?: string
  album?: string
  genre?: string
  year?: number
  number?: number
  disc?: number
  durationMs?: number
  plays: number
  /** Album rating on Apple's 0–100 scale, when set by hand. */
  albumRating?: number
}

export interface AppleAlbum {
  key: string
  title: string
  artist: string
  year?: string
  genres: string[]
  tracks: Track[]
  plays: number
  /** 0–5 stars. */
  rating?: number
}

type Plist = string | number | boolean | Plist[] | { [k: string]: Plist }

function plistValue(el: Element): Plist {
  switch (el.tagName) {
    case 'dict': {
      const out: Record<string, Plist> = {}
      const kids = Array.from(el.children)
      for (let i = 0; i + 1 < kids.length; i += 2) out[kids[i].textContent ?? ''] = plistValue(kids[i + 1])
      return out
    }
    case 'array': return Array.from(el.children).map(plistValue)
    case 'integer': case 'real': return Number(el.textContent)
    case 'true': return true
    case 'false': return false
    default: return el.textContent ?? ''
  }
}

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const num = (v: unknown) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN
  return Number.isFinite(n) ? n : undefined
}

/** Tracks of a Library.xml export. */
export function readLibraryXml(text: string): AppleTrack[] {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  const root = doc.querySelector('plist > dict')
  if (!root) throw new Error('Not an Apple library file')
  const lib = plistValue(root) as Record<string, Plist>
  const tracks = lib.Tracks
  if (!tracks || typeof tracks !== 'object' || Array.isArray(tracks)) throw new Error('Not an Apple library file')
  return Object.values(tracks).flatMap((raw): AppleTrack[] => {
    const t = raw as Record<string, Plist>
    if (t.Podcast || t.Movie || t['TV Show'] || t['Music Video'] || t['Audiobook'] || /video|audiobook|podcast/i.test(String(t.Kind ?? ''))) return []
    const name = str(t.Name)
    if (!name) return []
    return [{
      name,
      artist: str(t.Artist),
      albumArtist: str(t['Album Artist']),
      album: str(t.Album),
      genre: str(t.Genre),
      year: num(t.Year),
      number: num(t['Track Number']),
      disc: num(t['Disc Number']),
      durationMs: num(t['Total Time']),
      plays: num(t['Play Count']) ?? 0,
      albumRating: t['Album Rating Computed'] ? undefined : num(t['Album Rating']),
    }]
  })
}

/** Tracks of the data request's "Apple Music Library Tracks.json". */
export function readLibraryJson(text: string): AppleTrack[] {
  const data = JSON.parse(text) as unknown
  if (!Array.isArray(data)) throw new Error('Not an Apple Music library file')
  const pick = (o: Record<string, unknown>, ...keys: string[]) => keys.map((k) => o[k]).find((v) => v !== undefined && v !== '')
  return data.flatMap((raw): AppleTrack[] => {
    const o = (raw ?? {}) as Record<string, unknown>
    if (/video|podcast|audiobook/i.test(String(pick(o, 'Content Type', 'Kind') ?? ''))) return []
    const name = str(pick(o, 'Title', 'Name', 'Song Name'))
    if (!name) return []
    return [{
      name,
      artist: str(pick(o, 'Artist', 'Artist Name')),
      albumArtist: str(pick(o, 'Album Artist')),
      album: str(pick(o, 'Album', 'Album Name')),
      genre: str(pick(o, 'Genre')),
      year: num(pick(o, 'Track Year', 'Year', 'Release Year')),
      number: num(pick(o, 'Track Number On Album', 'Track Number')),
      disc: num(pick(o, 'Disc Number Of Album', 'Disc Number')),
      durationMs: num(pick(o, 'Track Duration', 'Total Time')),
      plays: num(pick(o, 'Track Play Count', 'Play Count')) ?? 0,
      albumRating: num(pick(o, 'Album Rating')),
    }]
  })
}

export function readAppleLibrary(text: string): AppleTrack[] {
  return text.trimStart().startsWith('<') ? readLibraryXml(text) : readLibraryJson(text)
}

const mmss = (ms?: number) => {
  if (!ms) return ''
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Songs grouped into albums, in artist then title order. */
export function groupAlbums(tracks: AppleTrack[]): AppleAlbum[] {
  const groups = new Map<string, AppleTrack[]>()
  for (const t of tracks) {
    if (!t.album) continue
    const artist = t.albumArtist ?? t.artist ?? ''
    const key = `${artist.toLowerCase()}::${t.album.toLowerCase()}`
    groups.set(key, [...(groups.get(key) ?? []), t])
  }
  return [...groups.entries()].map(([key, list]): AppleAlbum => {
    const first = list[0]
    const artist = first.albumArtist ?? first.artist ?? ''
    const sorted = [...list].sort((a, b) => (a.disc ?? 1) - (b.disc ?? 1) || (a.number ?? 0) - (b.number ?? 0))
    const discs = new Set(sorted.map((t) => t.disc ?? 1)).size
    const years = list.map((t) => t.year).filter((y): y is number => !!y)
    const rated = list.map((t) => t.albumRating).find((r) => r != null && r > 0)
    return {
      key,
      title: first.album!,
      artist,
      year: years.length ? String(Math.min(...years)) : undefined,
      genres: [...new Set(list.map((t) => t.genre).filter((g): g is string => !!g))].slice(0, 3),
      tracks: sorted.map((t, i) => ({
        id: crypto.randomUUID(),
        number: t.number ? (discs > 1 ? `${t.disc ?? 1}-${t.number}` : String(t.number)) : String(i + 1),
        name: t.name,
        artist: t.artist && t.artist !== artist ? t.artist : undefined,
        duration: mmss(t.durationMs),
      })),
      plays: list.reduce((n, t) => n + t.plays, 0),
      rating: rated ? Math.round(rated / 20) : undefined,
    }
  }).sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title))
}
