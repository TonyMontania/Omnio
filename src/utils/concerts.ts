// Upcoming concerts of the artists in your Music library, from
// Ticketmaster's Discovery API. A search by name also finds tribute
// bands and festivals that mention the artist, so only shows where the
// artist is one of the acts are kept.

import type { AnyItem, MusicArtist } from '../types'

export interface Concert {
  id: string
  artist: string
  name: string
  date: string
  time?: string
  venue?: string
  city?: string
  country?: string
  url?: string
}

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]+/gu, '')

/** The shows in a Discovery answer where the artist is one of the acts. */
export function readConcerts(raw: unknown, artist: string): Concert[] {
  const key = norm(artist)
  return list(obj(obj(raw)._embedded).events).flatMap((e): Concert[] => {
    const ev = obj(e)
    const acts = list(obj(ev._embedded).attractions).map((a) => str(obj(a).name) ?? '')
    if (!acts.some((a) => norm(a) === key)) return []
    const start = obj(obj(ev.dates).start)
    const date = str(start.localDate)
    const id = str(ev.id)
    if (!date || !id) return []
    const venue = obj(list(obj(ev._embedded).venues)[0])
    return [{
      id, artist, date,
      name: str(ev.name) ?? artist,
      time: str(start.localTime)?.slice(0, 5),
      venue: str(venue.name),
      city: str(obj(venue.city).name),
      country: str(obj(venue.country).name),
      url: str(ev.url),
    }]
  })
}

/** Artists to look up: saved profiles first, then album artists, once each. */
export function libraryArtists(artists: MusicArtist[], items: AnyItem[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  const add = (name?: string) => {
    const n = name?.trim()
    if (!n || seen.has(norm(n))) return
    seen.add(norm(n))
    out.push(n)
  }
  artists.forEach((a) => add(a.name))
  items.filter((i) => i.categoryId === 'musica').forEach((i) => add(i.artist))
  return out
}

/** All shows by date, the same show once. */
export function byDate(all: Concert[]): Concert[] {
  const seen = new Set<string>()
  return all.filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true))).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))
}
