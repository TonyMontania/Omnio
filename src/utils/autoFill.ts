// Filling in a title added with just its name (Quick add): Omnio looks it
// up on the library's usual source and, only when a result's title
// matches exactly, fills the fields that are still empty. Nothing you
// typed is replaced, and no match means nothing changes.

import type { AnyItem } from '../types'
import { aniListAnimePatch, aniListCover, aniListMangaPatch, matchAniListMedia, type AniListMedia } from './anilist'
import { gameToPatch, IMG, type Game } from './igdb'
import { COVER_URL, hitToPatch, type OlHit } from './openLibrary'
import { BACK_URL, detailsToPatch, POSTER_URL, type Details, type Hit } from './tmdb'

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string }

export interface AutoFillKeys {
  tmdb?: string
  igdbId?: string
  igdbSecret?: string
}

export interface AutoFillFound {
  source: string
  patch: Partial<AnyItem>
  coverUrl?: string
  bannerUrl?: string
}

/** found: a match; none: searched, nothing matched exactly; failed: the source didn't answer. */
export type AutoFillResult = { kind: 'found'; found: AutoFillFound } | { kind: 'none' } | { kind: 'failed' }

type Invoke = (channel: string, ...args: unknown[]) => Promise<unknown>

const ANIME = new Set(['anime', 'donghua'])
const MANGA = new Set(['manga', 'manhwa', 'manhua', 'light_novels'])

/** The source a library is filled from, or null when there's none (or its key isn't set). */
export function autoFillSource(categoryId: string, keys: AutoFillKeys): string | null {
  if (ANIME.has(categoryId) || MANGA.has(categoryId)) return 'AniList'
  if (categoryId === 'libros') return 'Open Library'
  if ((categoryId === 'peliculas' || categoryId === 'series') && (keys.tmdb ?? '').trim().length >= 20) return 'TMDb'
  if (categoryId === 'videojuegos' && (keys.igdbId ?? '').trim().length > 8 && (keys.igdbSecret ?? '').trim().length > 8) return 'IGDB'
  return null
}

const norm = (s?: string | null) => (s ?? '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')

/** True when one of the candidate titles is the item's title, ignoring case, accents and punctuation. */
export function titleMatches(title: string, candidates: (string | null | undefined)[]): boolean {
  const want = norm(title)
  return !!want && candidates.some((c) => norm(c) === want)
}

const isEmpty = (v: unknown) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

// The title stays as you typed it, and tags are yours.
const NEVER = new Set(['id', 'categoryId', 'title', 'tags', 'cover', 'bannerImage', 'createdAt', 'rating'])

/**
 * The part of a fetched patch that only lands on fields the item leaves
 * empty. The source's own title joins the alternative titles instead.
 */
export function fillEmpty(item: AnyItem, patch: Partial<AnyItem>): Partial<AnyItem> {
  const out: Record<string, unknown> = {}
  const cur = item as unknown as Record<string, unknown>
  const mine = norm(item.title)
  const alts = Array.from(new Set([patch.title, ...(patch.alternativeTitles ?? [])].filter((x): x is string => !!x && norm(x) !== mine)))
  patch = { ...patch, alternativeTitles: alts }
  for (const [k, v] of Object.entries(patch)) {
    if (NEVER.has(k) || isEmpty(v) || !isEmpty(cur[k])) continue
    out[k] = v
  }
  return out as Partial<AnyItem>
}

/** Looks the item up on its library's source. */
export async function lookUp(item: AnyItem, keys: AutoFillKeys, invoke: Invoke): Promise<AutoFillResult> {
  const source = autoFillSource(item.categoryId, keys)
  if (!source) return { kind: 'none' }
  try {
    if (source === 'AniList') {
      const kind = ANIME.has(item.categoryId) ? 'ANIME' : item.categoryId === 'light_novels' ? 'NOVEL' : 'MANGA'
      const r = await invoke('anilist:search', item.title, kind) as Envelope<AniListMedia[]>
      if (!r?.ok) return { kind: 'failed' }
      const m = matchAniListMedia(r.data, [item.title])
      if (!m) return { kind: 'none' }
      return { kind: 'found', found: { source, patch: kind === 'ANIME' ? aniListAnimePatch(m) : aniListMangaPatch(m), coverUrl: aniListCover(m), bannerUrl: m.bannerImage } }
    }
    if (source === 'Open Library') {
      const r = await invoke('openlibrary:search', item.title) as Envelope<OlHit[]>
      if (!r?.ok) return { kind: 'failed' }
      const hit = r.data.find((h) => titleMatches(item.title, [h.title]))
      if (!hit) return { kind: 'none' }
      return { kind: 'found', found: { source, patch: await hitToPatch(hit), coverUrl: COVER_URL(hit.cover_i) ?? undefined } }
    }
    if (source === 'TMDb') {
      const kind = item.categoryId === 'peliculas' ? 'movie' : 'tv'
      const r = await invoke('tmdb:search', keys.tmdb, item.title, kind) as Envelope<Hit[]>
      if (!r?.ok) return { kind: 'failed' }
      const hit = r.data.find((h) => titleMatches(item.title, [h.title, h.name, h.original_title, h.original_name]))
      if (!hit) return { kind: 'none' }
      const d = await invoke('tmdb:details', keys.tmdb, kind, hit.id) as Envelope<Details>
      if (!d?.ok) return { kind: 'failed' }
      return { kind: 'found', found: { source, patch: detailsToPatch(kind, d.data), coverUrl: POSTER_URL(d.data.poster_path) ?? undefined, bannerUrl: BACK_URL(d.data.backdrop_path) ?? undefined } }
    }
    if (source === 'IGDB') {
      const r = await invoke('igdb:search', keys.igdbId, keys.igdbSecret, item.title) as Envelope<Game[]>
      if (!r?.ok) return { kind: 'failed' }
      const hit = r.data
        .filter((g) => titleMatches(item.title, [g.name, ...(g.alternative_names ?? []).map((a) => a.name)]))
        .sort((a, b) => (b.total_rating_count ?? 0) - (a.total_rating_count ?? 0))[0]
      if (!hit) return { kind: 'none' }
      const art = hit.artworks?.[0]?.image_id ?? hit.screenshots?.[0]?.image_id
      return { kind: 'found', found: { source, patch: gameToPatch(hit), coverUrl: hit.cover?.image_id ? IMG(hit.cover.image_id, 't_cover_big') : undefined, bannerUrl: art ? IMG(art, 't_1080p') : undefined } }
    }
  } catch {
    return { kind: 'failed' }
  }
  return { kind: 'none' }
}
