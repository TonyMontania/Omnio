// Turns the album Omnio's VGMdb window sends (read off the album page by
// src-tauri/src/handlers/vgmdb_picker.js) into fields of a Music item.

import type { Item, MusicSource, MusicType, Track } from '../types'
import { creditLine, vgmdbTrackCredits } from './vgmdbTrackCredits'

export interface VgmdbTrack { number: string; title: string; time: string }
export interface VgmdbDisc { name: string; tracks: VgmdbTrack[] }
export interface VgmdbAlbum {
  id: string
  url: string
  titles: { en?: string; ja?: string; 'ja-Latn'?: string }
  /** Rows of the release table, by their English label ("Catalog Number", "Release Date"…). */
  info: Record<string, string>
  credits: { role: string; names: string }[]
  discs: VgmdbDisc[]
  /** The Notes block, one line per line break. */
  notes?: string
  cover: string
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** "Sep 04, 2025" → full date; "Jun 2017" or "2017" → year only. */
export function parseVgmdbDate(raw: string | undefined): { year?: string; date?: string } {
  const s = (raw ?? '').trim()
  const full = s.match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})/)
  if (full) {
    const m = MONTHS.indexOf(full[1].toLowerCase())
    if (m >= 0) return { year: full[3], date: `${full[3]}-${String(m + 1).padStart(2, '0')}-${full[2].padStart(2, '0')}` }
  }
  const year = s.match(/\b(\d{4})\b/)
  return year ? { year: year[1] } : {}
}

/** Names in a credit cell: "A, B / C" → [A, B, C]. Notes in parentheses go. */
export function splitNames(raw: string): string[] {
  return raw
    .replace(/\([^)]*\)/g, '')
    .split(/\s*(?:,|\/|、|&)\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function namesFor(album: VgmdbAlbum, roles: RegExp): string[] {
  const out: string[] = []
  for (const c of album.credits) {
    if (!roles.test(c.role)) continue
    for (const n of splitNames(c.names)) if (!out.includes(n)) out.push(n)
  }
  return out
}

function typeOf(classification: string): { type?: MusicType; source?: MusicSource } {
  const c = classification.toLowerCase()
  if (/soundtrack|original|arrangement|vocal/.test(c)) return { type: 'ost', source: 'soundtrack' }
  if (/live/.test(c)) return { type: 'live' }
  return {}
}

/** Album length as "m:ss" → seconds, ignoring blanks. */
function seconds(time: string): number {
  const parts = time.split(':').map(Number)
  if (parts.length < 2 || parts.some((n) => !Number.isFinite(n))) return 0
  return parts.reduce((acc, n) => acc * 60 + n, 0)
}

export function vgmdbToPatch(album: VgmdbAlbum, newId: () => string = () => crypto.randomUUID()): {
  patch: Partial<Item>
  coverUrl?: string
} {
  const en = album.titles.en?.trim() ?? ''
  const romaji = album.titles['ja-Latn']?.trim() ?? ''
  const ja = album.titles.ja?.trim() ?? ''
  const title = en || romaji || ja
  const alternativeTitles = [romaji, ja].filter((v, i, all) => v && v !== title && all.indexOf(v) === i)

  const { year, date } = parseVgmdbDate(album.info['Release Date'])
  const { type, source } = typeOf(album.info.Classification ?? '')
  const composers = namesFor(album, /^(composer|music|composition)/i)
  const performers = namesFor(album, /^(performer|vocals?|arranger|arrangement)/i)
  const artist = (composers.length > 0 ? composers : performers).join(', ')
  // Company names carry commas ("SQUARE ENIX CO., LTD."), so only " / " separates them.
  const label = (album.info.Label ?? album.info.Publisher ?? album.info.Organizations ?? '').split(/\s+\/\s+/)[0].trim()
  const producers = namesFor(album, /producer/i)

  const multiDisc = album.discs.length > 1
  const discNo = (disc: VgmdbDisc, i: number) => Number(disc.name.match(/\d+/)?.[0] ?? i + 1)
  const perTrack = vgmdbTrackCredits(
    album.notes ?? '',
    album.credits,
    album.discs.flatMap((d, i) => d.tracks.map((tr) => ({ disc: discNo(d, i), number: Number(tr.number) || 0, title: tr.title }))),
  )
  const tracks: Track[] = []
  album.discs.forEach((disc, i) => {
    const dn = discNo(disc, i)
    for (const tr of disc.tracks) {
      if (!tr.title) continue
      const credits = perTrack.get(`${dn}:${Number(tr.number) || 0}`) ?? []
      // Singers first, then the composer; only kept when it isn't the album's artist.
      const lead = (credits.find((c) => c.role === 'Vocals') ?? credits.find((c) => c.role.startsWith('Composer')))?.names.join(', ')
      tracks.push({
        id: newId(),
        number: tr.number.replace(/^0+(?=\d)/, '') || String(tracks.length + 1),
        name: tr.title,
        artist: lead && lead !== artist ? lead : undefined,
        duration: seconds(tr.time) > 0 ? tr.time : '',
        disc: multiDisc ? String(dn) : undefined,
        credits: credits.length > 0 ? creditLine(credits) : undefined,
      })
    }
  })

  const patch: Partial<Item> = {
    title: title || undefined,
    artist: artist || undefined,
    alternativeTitles: alternativeTitles.length > 0 ? alternativeTitles : undefined,
    releaseYear: year,
    releaseDate: date,
    musicType: type,
    musicSource: source,
    label: label || undefined,
    producers: producers.length > 0 ? producers : undefined,
    discCount: multiDisc ? String(album.discs.length) : undefined,
    hasTracks: tracks.length > 0,
    tracks: tracks.length > 0 ? tracks : undefined,
  }
  const coverUrl = /^https:\/\/([a-z-]+\.)?vgm\.io\//.test(album.cover) ? album.cover : undefined
  return { patch, coverUrl }
}

/** A plain object with the album's shape, or null when the window sent something else. */
export function asVgmdbAlbum(value: unknown): VgmdbAlbum | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Partial<VgmdbAlbum>
  if (!v.titles || typeof v.titles !== 'object' || !Array.isArray(v.discs)) return null
  return {
    id: String(v.id ?? ''),
    url: String(v.url ?? ''),
    titles: v.titles,
    info: v.info && typeof v.info === 'object' ? v.info : {},
    credits: Array.isArray(v.credits) ? v.credits : [],
    discs: v.discs,
    notes: typeof v.notes === 'string' ? v.notes : '',
    cover: String(v.cover ?? ''),
  }
}
