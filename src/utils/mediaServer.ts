// Watched movies and shows read from the user's own media server (Plex,
// Jellyfin / Emby or Kodi), and how they line up with the library. The
// server is only read; src-tauri/src/handlers/mediaserver.rs fetches its
// raw answers and this turns them into rows.

import type { Item } from '../types'

export type MediaServerKind = 'plex' | 'jellyfin' | 'kodi'

/** The connection kept in settings so the next sync is one click. */
export interface MediaServerConnection {
  kind: MediaServerKind
  url: string
  token?: string
  user?: string
  password?: string
}

export interface WatchedRow {
  key: string
  kind: 'movie' | 'show'
  title: string
  year?: string
  /** Movies: times played. Shows: episodes watched. */
  watched: number
  totalEpisodes?: number
  lastWatchedAt?: string
  rating?: number
  imdbId?: string
  tmdbId?: number
}

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {})
const arr = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(obj) : [])
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0)

function yearOf(v: unknown): string | undefined {
  const m = /^(\d{4})/.exec(String(v ?? ''))
  return m && m[1] !== '0000' ? m[1] : undefined
}

function dateOf(v: unknown): string | undefined {
  if (typeof v === 'number' && v > 0) return new Date(v * 1000).toISOString().slice(0, 10)
  const s = str(v)
  if (!s) return undefined
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s)
  // Kodi writes 0000-00-00 and .NET 0001-01-01 for "never".
  return m && !m[1].startsWith('000') ? m[1] : undefined
}

// Servers rate out of 10; the library rates out of 5 in half steps.
function rating(v: unknown): number | undefined {
  const r = num(v)
  return r > 0 ? Math.round(r) / 2 : undefined
}

const imdbOf = (v: unknown) => {
  const s = str(v)
  return s && /^tt\d+$/.test(s) ? s : undefined
}
const tmdbOf = (v: unknown) => {
  const n = num(v)
  return n > 0 ? n : undefined
}

function row(kind: WatchedRow['kind'], title: string, year: string | undefined, rest: Omit<WatchedRow, 'key' | 'kind' | 'title' | 'year'>): WatchedRow {
  return { key: `${kind}:${normalizeTitle(title)}:${year ?? ''}`, kind, title, year, ...rest }
}

function plexIds(guids: unknown): { imdbId?: string; tmdbId?: number } {
  const ids: { imdbId?: string; tmdbId?: number } = {}
  for (const g of arr(guids)) {
    const id = str(g.id) ?? ''
    if (id.startsWith('imdb://')) ids.imdbId = imdbOf(id.slice(7))
    else if (id.startsWith('tmdb://')) ids.tmdbId = tmdbOf(id.slice(7))
  }
  return ids
}

function parsePlex(raw: Obj): WatchedRow[] {
  const rows: WatchedRow[] = []
  for (const section of arr(raw.sections)) {
    for (const m of arr(section.items)) {
      const title = str(m.title)
      if (!title) continue
      const base = { lastWatchedAt: dateOf(m.lastViewedAt), rating: rating(m.userRating), ...plexIds(m.Guid) }
      if (section.type === 'movie') {
        const plays = num(m.viewCount)
        if (plays > 0) rows.push(row('movie', title, yearOf(m.year), { ...base, watched: plays }))
      } else if (section.type === 'show') {
        const seen = num(m.viewedLeafCount)
        if (seen > 0) rows.push(row('show', title, yearOf(m.year), { ...base, watched: seen, totalEpisodes: num(m.leafCount) || undefined }))
      }
    }
  }
  return rows
}

function parseJellyfin(raw: Obj): WatchedRow[] {
  // Watched episodes per show, and when the latest one was played.
  const episodes = new Map<string, { count: number; last?: string }>()
  for (const e of arr(raw.episodes)) {
    const id = str(e.SeriesId)
    if (!id) continue
    const entry = episodes.get(id) ?? { count: 0 }
    entry.count++
    const played = dateOf(obj(e.UserData).LastPlayedDate)
    if (played && (!entry.last || played > entry.last)) entry.last = played
    episodes.set(id, entry)
  }
  const rows: WatchedRow[] = []
  for (const it of arr(raw.items)) {
    const title = str(it.Name)
    if (!title) continue
    const data = obj(it.UserData)
    const ids = obj(it.ProviderIds)
    const base = { imdbId: imdbOf(ids.Imdb), tmdbId: tmdbOf(ids.Tmdb) }
    if (it.Type === 'Movie') {
      if (!data.Played) continue
      rows.push(row('movie', title, yearOf(it.ProductionYear), { ...base, watched: Math.max(1, num(data.PlayCount)), lastWatchedAt: dateOf(data.LastPlayedDate) }))
    } else if (it.Type === 'Series') {
      const seen = episodes.get(str(it.Id) ?? '')
      if (!seen) continue
      rows.push(row('show', title, yearOf(it.ProductionYear), { ...base, watched: seen.count, lastWatchedAt: seen.last }))
    }
  }
  return rows
}

function parseKodi(raw: Obj): WatchedRow[] {
  const rows: WatchedRow[] = []
  for (const m of arr(raw.movies)) {
    const title = str(m.title) ?? str(m.label)
    const plays = num(m.playcount)
    if (!title || plays <= 0) continue
    const ids = obj(m.uniqueid)
    rows.push(row('movie', title, yearOf(m.year), {
      watched: plays, lastWatchedAt: dateOf(m.lastplayed), rating: rating(m.userrating), imdbId: imdbOf(ids.imdb), tmdbId: tmdbOf(ids.tmdb),
    }))
  }
  for (const s of arr(raw.tvshows)) {
    const title = str(s.title) ?? str(s.label)
    const seen = num(s.watchedepisodes)
    if (!title || seen <= 0) continue
    const ids = obj(s.uniqueid)
    rows.push(row('show', title, yearOf(s.year), {
      watched: seen, totalEpisodes: num(s.episode) || undefined, lastWatchedAt: dateOf(s.lastplayed),
      rating: rating(s.userrating), imdbId: imdbOf(ids.imdb), tmdbId: tmdbOf(ids.tmdb),
    }))
  }
  return rows
}

/** The watched movies and shows in a server's answer, sorted by title. */
export function parseMediaServer(kind: MediaServerKind, raw: unknown): WatchedRow[] {
  const data = obj(raw)
  const rows = kind === 'plex' ? parsePlex(data) : kind === 'jellyfin' ? parseJellyfin(data) : parseKodi(data)
  // The same title can sit in two server libraries (4K and HD copies).
  const byKey = new Map<string, WatchedRow>()
  for (const r of rows) {
    const prev = byKey.get(r.key)
    if (!prev) byKey.set(r.key, r)
    else {
      prev.watched = Math.max(prev.watched, r.watched)
      if ((r.lastWatchedAt ?? '') > (prev.lastWatchedAt ?? '')) prev.lastWatchedAt = r.lastWatchedAt
      prev.rating ??= r.rating
      prev.imdbId ??= r.imdbId
      prev.tmdbId ??= r.tmdbId
      prev.totalEpisodes ??= r.totalEpisodes
    }
  }
  return [...byKey.values()].sort((a, b) => a.title.localeCompare(b.title))
}

export function normalizeTitle(title: string): string {
  return title.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, '')
}

/** The library item a row refers to: by IMDb or TMDb id, else by title and year. */
export function findMatch(items: Item[], r: WatchedRow): Item | undefined {
  const categoryId = r.kind === 'movie' ? 'peliculas' : 'series'
  const pool = items.filter((it) => it.categoryId === categoryId)
  if (r.imdbId) {
    const hit = pool.find((it) => (it as { imdbId?: string }).imdbId === r.imdbId)
    if (hit) return hit
  }
  if (r.tmdbId) {
    const hit = pool.find((it) => (it as { tmdbId?: number }).tmdbId === r.tmdbId)
    if (hit) return hit
  }
  const title = normalizeTitle(r.title)
  return pool.find((it) => normalizeTitle(it.title) === title && (!r.year || !it.releaseYear || it.releaseYear === r.year))
}

/** What syncing a row changes on a matched item; null when nothing would. */
export function patchFor(item: Item, r: WatchedRow): Partial<Item> | null {
  const patch: Record<string, unknown> = {}
  const it = item as Item & { imdbId?: string; tmdbId?: number; episodesWatched?: string; totalEpisodes?: string; seriesStatus?: string }
  if (r.kind === 'movie') {
    if (!it.consumed) patch.consumed = true
  } else {
    const seen = Number.parseInt(it.episodesWatched ?? '', 10) || 0
    if (r.watched > seen) patch.episodesWatched = String(r.watched)
    if (r.totalEpisodes && !it.totalEpisodes) patch.totalEpisodes = String(r.totalEpisodes)
    if (!it.seriesStatus || it.seriesStatus === 'plan_to_watch') patch.seriesStatus = 'watching'
  }
  // A show with nothing left on the server may still be airing, so only
  // movies get a finished date.
  if (r.kind === 'movie' && r.lastWatchedAt && !it.finishedAt) patch.finishedAt = r.lastWatchedAt
  if (r.rating && !it.rating) patch.rating = r.rating
  if (r.imdbId && !it.imdbId) patch.imdbId = r.imdbId
  if (r.kind === 'show' && r.tmdbId && !it.tmdbId) patch.tmdbId = r.tmdbId
  return Object.keys(patch).length ? (patch as Partial<Item>) : null
}

/** A new library item for a row with no match. */
export function itemFor(r: WatchedRow, now = Date.now()): Item {
  const base = { id: crypto.randomUUID(), title: r.title, releaseYear: r.year, rating: r.rating, imdbId: r.imdbId, createdAt: now }
  if (r.kind === 'movie') return { ...base, categoryId: 'peliculas', consumed: true, finishedAt: r.lastWatchedAt } as Item
  return {
    ...base,
    categoryId: 'series',
    seriesStatus: 'watching',
    episodesWatched: String(r.watched),
    totalEpisodes: r.totalEpisodes ? String(r.totalEpisodes) : undefined,
    tmdbId: r.tmdbId,
  } as Item
}

/** Jellyfin with several users and none named: the error carries the names. */
export function jellyfinUsers(error: string): string[] | null {
  const m = /users:(.*)$/.exec(error)
  return m ? m[1].split(',').map((s) => s.trim()).filter(Boolean) : null
}
