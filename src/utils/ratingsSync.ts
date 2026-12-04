// IMDb, Rotten Tomatoes and Metacritic scores of movies and series, from
// OMDb with the user's key. A title is looked up by its IMDb id when it
// has one, else by title and year; scores are refreshed once a month and
// a miss is retried after a week. OMDb's free key allows 1000 requests a
// day, so each run only checks a handful.

import type { AnyItem, ExternalRatings } from '../types'
import { LOOKUP_RETRY_MS, type ItemPatch } from './airingSync'

const DAY = 24 * 60 * 60 * 1000
export const RATINGS_REFRESH_MS = 30 * DAY
const REQUEST_GAP_MS = 300

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string }

export interface OmdbAnswer {
  imdbId?: string | null
  imdbRating?: string | null
  metascore?: string | null
  ratings?: { Source?: string; Value?: string }[]
}

export interface RatingsApi {
  lookup: (item: { imdbId?: string; title: string; year?: string; kind: 'movie' | 'series' }) => Promise<Envelope<OmdbAnswer | null>>
  sleep: (ms: number) => Promise<void>
}

const known = (v?: string | null) => (v && v !== 'N/A' ? v : undefined)

export function ratingsFrom(a: OmdbAnswer, now: number): ExternalRatings {
  const source = (name: string) => known(a.ratings?.find((r) => r.Source === name)?.Value)
  const metacritic = known(a.metascore) ?? source('Metacritic')?.replace(/\/100$/, '')
  return {
    ...(known(a.imdbRating) && { imdb: known(a.imdbRating) }),
    ...(source('Rotten Tomatoes') && { rottenTomatoes: source('Rotten Tomatoes') }),
    ...(metacritic && { metacritic }),
    checkedAt: now,
  }
}

const kindOf = (item: AnyItem) => (item.categoryId === 'peliculas' ? 'movie' : item.categoryId === 'series' ? 'series' : null)

function isDue(item: AnyItem, now: number): boolean {
  const r = item.externalRatings
  if (!r) return true
  const found = r.imdb || r.rottenTomatoes || r.metacritic
  return now - r.checkedAt > (found ? RATINGS_REFRESH_MS : LOOKUP_RETRY_MS)
}

export async function syncRatings(items: AnyItem[], api: RatingsApi, opts: { now?: number; maxRequests?: number } = {}): Promise<ItemPatch[]> {
  const now = opts.now ?? Date.now()
  let budget = opts.maxRequests ?? 6
  const patches: ItemPatch[] = []
  for (const item of items) {
    if (budget <= 0) break
    const kind = kindOf(item)
    if (!kind || !isDue(item, now)) continue
    if (budget < (opts.maxRequests ?? 6)) await api.sleep(REQUEST_GAP_MS)
    budget--
    const year = kind === 'series' ? item.startYear : item.releaseYear ?? item.releaseDate?.slice(0, 4)
    const r = await api.lookup({ imdbId: item.imdbId, title: item.title, year, kind })
    if (!r.ok) break
    const patch: Partial<AnyItem> = { externalRatings: r.data ? ratingsFrom(r.data, now) : { checkedAt: now } }
    if (r.data?.imdbId && !item.imdbId) patch.imdbId = r.data.imdbId
    patches.push({ id: item.id, patch })
  }
  return patches
}

/** "IMDb 8.1 · RT 93% · Metacritic 74", or null when nothing is known. */
export function ratingsLine(r?: ExternalRatings): string | null {
  if (!r) return null
  const parts = [r.imdb && `IMDb ${r.imdb}`, r.rottenTomatoes && `RT ${r.rottenTomatoes}`, r.metacritic && `Metacritic ${r.metacritic}`].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : null
}
