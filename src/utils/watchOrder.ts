// A franchise's watch order from AniList relations: every season, movie
// and OVA in release order, matched against the library.

import type { AnyItem } from '../types'
import { ANIME_FORMAT_MAP, formatFuzzyDate, type FuzzyDate } from './anilist'

export interface FranchiseMedia {
  id: number
  title: { romaji?: string; english?: string; native?: string }
  synonyms?: string[]
  format?: string
  status?: string
  episodes?: number | null
  season?: string | null
  seasonYear?: number | null
  startDate?: FuzzyDate
  coverImage?: { large?: string; medium?: string }
  siteUrl?: string
}

export interface WatchOrderEntry { media: FranchiseMedia; mine?: AnyItem; watched: boolean; extra: boolean }

const norm = (s?: string) => (s ?? '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')

export const mediaTitle = (m: FranchiseMedia) => m.title.english || m.title.romaji || m.title.native || ''

/** OVAs, specials and music videos: watchable, but off the main line. */
export const isExtra = (format?: string) => format === 'OVA' || format === 'SPECIAL' || format === 'MUSIC'

const dateKey = (d?: FuzzyDate) =>
  d?.year ? `${d.year}-${String(d.month ?? 12).padStart(2, '0')}-${String(d.day ?? 31).padStart(2, '0')}` : '9999'

/** The library entry that is this media: by AniList id, then by any of its names. */
export function matchMedia(m: FranchiseMedia, items: AnyItem[]): AnyItem | undefined {
  const byId = items.find((i) => i.anilistId === m.id)
  if (byId) return byId
  const names = [m.title.english, m.title.romaji, m.title.native, ...(m.synonyms ?? [])].map(norm).filter(Boolean)
  return items.find((i) => [i.title, ...(i.alternativeTitles ?? [])].some((t) => names.includes(norm(t))))
}

export function watchOrder(media: FranchiseMedia[], items: AnyItem[]): WatchOrderEntry[] {
  return [...media]
    .sort((a, b) => dateKey(a.startDate).localeCompare(dateKey(b.startDate)) || a.id - b.id)
    .map((m) => {
      const mine = matchMedia(m, items)
      return { media: m, mine, watched: mine?.watchStatus === 'completed', extra: isExtra(m.format) }
    })
}

const SEASONS: Record<string, 'winter' | 'spring' | 'summer' | 'fall'> = { WINTER: 'winter', SPRING: 'spring', SUMMER: 'summer', FALL: 'fall' }

/** A new library entry for a media the user doesn't have yet. */
export function mediaToItem(m: FranchiseMedia, categoryId: string, franchise?: string): AnyItem {
  const aired = formatFuzzyDate(m.startDate)
  const names = [m.title.romaji, m.title.native].filter((n): n is string => !!n && n !== mediaTitle(m))
  return {
    id: crypto.randomUUID(),
    categoryId,
    title: mediaTitle(m),
    alternativeTitles: names.length ? names : undefined,
    createdAt: Date.now(),
    anilistId: m.id,
    animeFormat: m.format ? ANIME_FORMAT_MAP[m.format] : undefined,
    totalEpisodes: m.episodes ? String(m.episodes) : undefined,
    seasonYear: m.seasonYear ? String(m.seasonYear) : aired?.slice(0, 4),
    season: m.season ? SEASONS[m.season] : undefined,
    airedFrom: aired,
    releaseDate: aired,
    franchise,
    watchStatus: 'plan_to_watch',
    tags: [],
  } as AnyItem
}
