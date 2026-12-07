// Shikimori (shikimori.io) search results as library fields. Its ids are
// MyAnimeList's; names come in romaji, English, Japanese and Russian.

import type { Item, AnimeFormat, AiringStatus, PublicationStatus } from '../types'
import { inferDemographic } from './anilist'

export interface ShikimoriEntry {
  id: string
  name?: string
  russian?: string | null
  english?: string | null
  japanese?: string | null
  synonyms?: string[] | null
  kind?: string | null
  status?: string | null
  episodes?: number | null
  duration?: number | null
  volumes?: number | null
  chapters?: number | null
  airedOn?: { date?: string | null } | null
  releasedOn?: { date?: string | null } | null
  genres?: { name: string }[] | null
  studios?: { name: string }[] | null
  publishers?: { name: string }[] | null
  poster?: { originalUrl?: string | null } | null
  url?: string | null
  personRoles?: { rolesEn?: string[] | null; person?: { name?: string } | null }[] | null
}

const FORMATS: Record<string, AnimeFormat> = {
  tv: 'tv', movie: 'movie', ova: 'ova', ona: 'ona', special: 'special', tv_special: 'special', music: 'music',
}
const AIRING: Record<string, AiringStatus> = { anons: 'not_yet_aired', ongoing: 'airing', released: 'finished' }
const PUBLISHING: Record<string, PublicationStatus> = {
  anons: 'not_yet_released', ongoing: 'publishing', released: 'finished', paused: 'hiatus', discontinued: 'cancelled',
}

const n = (v?: number | null) => (v && v > 0 ? String(v) : undefined)
const names = (list?: { name: string }[] | null) => (list ?? []).map((x) => x.name).filter(Boolean)
const nonEmpty = <T,>(a: T[]) => (a.length ? a : undefined)

export function shikimoriTitle(e: ShikimoriEntry): string {
  return e.english || e.name || e.japanese || e.russian || ''
}

/** A poster that isn't Shikimori's "missing" placeholder. */
export function shikimoriPoster(e: ShikimoriEntry): string | undefined {
  const url = e.poster?.originalUrl ?? undefined
  return url && !url.includes('missing') ? url : undefined
}

export function shikimoriToPatch(e: ShikimoriEntry, kind: 'anime' | 'manga'): Partial<Item> {
  const title = shikimoriTitle(e)
  const alts = [e.name, e.english, e.japanese, e.russian, ...(e.synonyms ?? [])]
    .filter((x): x is string => !!x && x !== title)
  const genres = names(e.genres)
  const start = e.airedOn?.date ?? undefined
  const end = e.releasedOn?.date ?? undefined
  const patch: Partial<Item> = {
    title,
    alternativeTitles: nonEmpty([...new Set(alts)]),
    genres: nonEmpty(genres),
    demographic: inferDemographic(genres),
    releaseDate: start,
  }
  if (kind === 'anime') {
    return {
      ...patch,
      animeFormat: e.kind ? FORMATS[e.kind] : undefined,
      airingStatus: e.status ? AIRING[e.status] : undefined,
      totalEpisodes: n(e.episodes),
      episodeDuration: n(e.duration),
      studios: nonEmpty(names(e.studios)),
      airedFrom: start,
      airedTo: end,
      seasonYear: start?.slice(0, 4),
    }
  }
  const authors: string[] = []
  const artists: string[] = []
  for (const r of e.personRoles ?? []) {
    const who = r.person?.name
    const roles = (r.rolesEn ?? []).join(' ').toLowerCase()
    if (!who) continue
    if (/story|original creator|author/.test(roles) && !authors.includes(who)) authors.push(who)
    if (/art/.test(roles) && !artists.includes(who)) artists.push(who)
  }
  return {
    ...patch,
    pubStatus: e.status ? PUBLISHING[e.status] : undefined,
    totalVolumes: n(e.volumes),
    totalChapters: n(e.chapters),
    authors: nonEmpty(authors),
    mangaArtists: nonEmpty(artists),
    magazine: names(e.publishers)[0],
  }
}
