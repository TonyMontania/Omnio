// TMDb results shaped into Omnio fields, shared by its fetcher and by
// the automatic fill-in for Quick add (utils/autoFill).

import type { Item, Season, SeriesFormat } from '../types'

export type Kind = 'movie' | 'tv'

// Only the fields we actually consume, typed loosely — TMDb payloads are
// consistent enough that runtime shape-checks aren't worth the ceremony.
export interface Hit {
  id: number
  title?: string        // movie
  name?: string         // tv
  original_title?: string
  original_name?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  release_date?: string
  first_air_date?: string
  vote_average?: number
}

export interface CrewMember { name: string; job?: string; department?: string }
export interface CastMember { name: string }
export interface Company    { name: string }
export interface Network    { name: string }
export interface Genre      { name: string }
export interface Country    { iso_3166_1: string; name?: string }
export interface Language   { iso_639_1: string; english_name?: string }
export interface TmdbSeason { season_number: number; episode_count?: number; air_date?: string; name?: string }
export interface Collection { name: string }
export interface MovieReleaseDate { certification?: string; type?: number }
export interface MovieReleaseCountry { iso_3166_1: string; release_dates?: MovieReleaseDate[] }
export interface TvContentRating { iso_3166_1: string; rating?: string }
export interface Details {
  id: number
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  overview?: string
  tagline?: string
  poster_path?: string | null
  backdrop_path?: string | null
  release_date?: string
  first_air_date?: string
  last_air_date?: string
  runtime?: number
  episode_run_time?: number[]      // tv: minutes per episode, array of samples
  number_of_seasons?: number
  number_of_episodes?: number
  genres?: Genre[]
  production_companies?: Company[]
  production_countries?: Country[]
  spoken_languages?: Language[]
  networks?: Network[]
  origin_country?: string[]
  status?: string
  type?: string             // 'Miniseries' / 'Scripted' / 'Reality' etc.
  seasons?: TmdbSeason[]
  credits?: { cast?: CastMember[]; crew?: CrewMember[] }
  created_by?: { name: string }[]
  alternative_titles?: { titles?: { title: string }[]; results?: { title: string }[] }
  belongs_to_collection?: Collection | null
  release_dates?: { results?: MovieReleaseCountry[] }   // movies
  content_ratings?: { results?: TvContentRating[] }     // tv
  keywords?: { keywords?: { name: string }[]; results?: { name: string }[] }
}

// TMDb reports certifications per country. Prefer US, then GB, then AU,
// then whatever's first. TV series follow the same pattern under content_ratings.
export function pickCertification(entries?: { iso_3166_1: string; rating?: string; release_dates?: MovieReleaseDate[] }[]): string | undefined {
  if (!entries || entries.length === 0) return undefined
  const order = ['US', 'GB', 'AU', 'CA']
  const pickFrom = (e: typeof entries[number]) => e.rating || e.release_dates?.find((d) => d.certification)?.certification
  for (const c of order) {
    const hit = entries.find((e) => e.iso_3166_1 === c && pickFrom(e))
    if (hit) return pickFrom(hit)
  }
  for (const e of entries) { const v = pickFrom(e); if (v) return v }
  return undefined
}

export const IMG_BASE   = 'https://image.tmdb.org/t/p'
export const POSTER_URL = (p?: string | null) => (p ? `${IMG_BASE}/w780${p}` : null)
export const BACK_URL   = (p?: string | null) => (p ? `${IMG_BASE}/w1280${p}` : null)
export const THUMB_URL  = (p?: string | null) => (p ? `${IMG_BASE}/w185${p}` : null)

export function jobIs(job: string | undefined, want: string[]): boolean {
  if (!job) return false
  return want.some((w) => job.toLowerCase() === w.toLowerCase())
}

export function mapSeriesFormat(d: Details): SeriesFormat | undefined {
  const t = (d.type ?? '').toLowerCase()
  const s = (d.status ?? '').toLowerCase()
  if (t.includes('miniseries') || t.includes('limited')) return 'miniseries'
  if (t.includes('anthology')) return 'anthology'
  if (s.includes('ended') || s.includes('canceled')) return 'ended'
  if (s.includes('returning') || s.includes('production')) return 'ongoing'
  return undefined
}

export function detailsToPatch(kind: Kind, d: Details): Partial<Item> {
  const display = kind === 'movie' ? (d.title ?? d.original_title ?? '') : (d.name ?? d.original_name ?? '')
  const genres = d.genres?.map((g) => g.name)

  const rawTitles = kind === 'movie'
    ? [d.title, d.original_title]
    : [d.name, d.original_name]
  const alts = Array.from(new Set(rawTitles.filter(Boolean))).filter((t) => t !== display) as string[]

  const patch: Partial<Item> = {
    title: display,
    alternativeTitles: alts.length ? alts : undefined,
    genres,
    tags: undefined,
  }

  const cast = d.credits?.cast?.slice(0, 15).map((c) => c.name)
  const crew = d.credits?.crew ?? []

  if (kind === 'movie') {
    patch.movieDescription = d.overview || d.tagline || undefined
    patch.releaseDate = d.release_date || undefined
    patch.cast = cast
    patch.directors = crew.filter((c) => jobIs(c.job, ['Director'])).map((c) => c.name)
    patch.writers   = crew.filter((c) => jobIs(c.job, ['Writer', 'Screenplay', 'Story'])).map((c) => c.name)
    patch.productionCompanies = d.production_companies?.map((c) => c.name)
    if (d.runtime) patch.duration = String(d.runtime)   // stored as minutes
    if (d.belongs_to_collection?.name) patch.franchise = d.belongs_to_collection.name
    const cert = pickCertification(d.release_dates?.results)
    if (cert) patch.contentRating = cert
  } else {
    patch.seriesDescription = d.overview || d.tagline || undefined
    patch.releaseDate = d.first_air_date || undefined
    // first_air_date + last_air_date go into the aired-range too so the
    // detail modal shows "2015 → 2019" alongside the release date.
    if (d.first_air_date) {
      patch.airedFrom = d.first_air_date
      // Series editor exposes "First season year" separately from the aired
      // range — populate both so the year fields don't stay empty when the
      // user only fetches metadata without opening the aired-range field.
      const y = d.first_air_date.slice(0, 4)
      if (/^\d{4}$/.test(y)) patch.startYear = y
    }
    if (d.last_air_date) {
      patch.airedTo = d.last_air_date
      const y = d.last_air_date.slice(0, 4)
      if (/^\d{4}$/.test(y)) patch.endYear = y
    }
    // TV series don't have belongs_to_collection, but number_of_episodes
    // gives us the series-level total that number_of_seasons doesn't.
    if (d.number_of_episodes) patch.totalEpisodes = String(d.number_of_episodes)
    if (d.number_of_seasons) patch.unitCount = String(d.number_of_seasons)
    if (d.episode_run_time && d.episode_run_time.length > 0) {
      patch.episodeDuration = String(d.episode_run_time[0])
    }
    patch.cast = cast
    // "Directors" for series is an ambiguous field in TMDb — creators are
    // most useful as showrunners, and directing episodes rotates.
    patch.directors = crew.filter((c) => jobIs(c.job, ['Director'])).slice(0, 5).map((c) => c.name)
    patch.showrunners = d.created_by?.map((c) => c.name) ?? []
    patch.writers = crew.filter((c) => jobIs(c.job, ['Writer', 'Screenplay', 'Story'])).slice(0, 10).map((c) => c.name)
    patch.network = d.networks?.[0]?.name
    patch.country = d.origin_country?.[0] || d.production_countries?.[0]?.iso_3166_1
    patch.language = d.spoken_languages?.[0]?.english_name || d.spoken_languages?.[0]?.iso_639_1
    patch.seriesFormat = mapSeriesFormat(d)
    const cert = pickCertification(d.content_ratings?.results)
    if (cert) patch.contentRating = cert
    if (d.seasons && d.seasons.length > 0) {
      patch.hasSeasons = true
      patch.seasons = d.seasons
        // TMDb often includes a "Season 0" for specials — keep it, callers can
        // delete if they don't want it.
        .filter((s) => s.season_number !== undefined)
        .map<Season>((s) => ({
          id: crypto.randomUUID(),
          number: String(s.season_number),
          title: s.name && !/^Season\s+\d+$/i.test(s.name) ? s.name : undefined,
          year: s.air_date ? s.air_date.slice(0, 4) : undefined,
          totalEpisodes: s.episode_count ? String(s.episode_count) : undefined,
        }))
    }
  }

  return patch
}
