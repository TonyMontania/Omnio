// Anime and manga lists brought over from MyAnimeList, AniList, Shikimori
// and Kitsu: MAL and AniList's XML exports, and a user's public list read
// by username. Every source is turned into the same entries, then into
// library items. Manga from Korea or China go to Manhwa or Manhua, and
// light novels to Light Novels.

import type { AnimeStatus, Item, MangaStatus } from '../types'
import { formatFuzzyDate, type FuzzyDate } from './anilist'

export type ListKind = 'anime' | 'manga'
export type ListCategory = 'anime' | 'manga' | 'manhwa' | 'manhua' | 'light_novels'

export interface ListEntry {
  kind: ListKind
  /** The library it goes to: manga by default for manga. */
  category?: ListCategory
  id?: number
  anilistId?: number
  title: string
  altTitles: string[]
  cover?: string
  totalEpisodes?: string
  watched?: string
  totalChapters?: string
  totalVolumes?: string
  readChapters?: string
  readVolumes?: string
  /** Out of 10. */
  score?: number
  /** MAL's own words ("Watching", "Plan to Read"); see the maps below. */
  status?: string
  startDate?: string
  finishDate?: string
  timesConsumed?: number
  tags?: string[]
  notes?: string
}

export const MAL_ANIME_STATUS: Record<string, AnimeStatus> = {
  'Watching': 'watching',
  'Completed': 'completed',
  'On-Hold': 'paused',
  'Dropped': 'dropped',
  'Plan to Watch': 'plan_to_watch',
}
export const MAL_MANGA_STATUS: Record<string, MangaStatus> = {
  'Reading': 'reading',
  'Completed': 'completed',
  'On-Hold': 'paused',
  'Dropped': 'dropped',
  'Plan to Read': 'plan_to_read',
}

export function normalizeDate(s?: string): string | undefined {
  if (!s || s === '0000-00-00') return undefined
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined
}

const count = (n: unknown) => (typeof n === 'number' && n > 0 ? String(n) : undefined)
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})

/** In MAL's words, so every source shares the status maps. */
function statusWords(kind: ListKind, s: 'current' | 'completed' | 'paused' | 'dropped' | 'planning'): string {
  const words = {
    current: kind === 'anime' ? 'Watching' : 'Reading',
    completed: 'Completed',
    paused: 'On-Hold',
    dropped: 'Dropped',
    planning: kind === 'anime' ? 'Plan to Watch' : 'Plan to Read',
  }
  return words[s]
}

/** Where a comic goes by its country: Korea's to Manhwa, China's and Taiwan's to Manhua. */
export function comicCategory(country?: string): ListCategory {
  return country === 'KR' ? 'manhwa' : country === 'CN' || country === 'TW' ? 'manhua' : 'manga'
}

const ANILIST_STATUS: Record<string, Parameters<typeof statusWords>[1]> = {
  CURRENT: 'current', REPEATING: 'current', COMPLETED: 'completed', PAUSED: 'paused', DROPPED: 'dropped', PLANNING: 'planning',
}

/** An AniList list entry (MediaListCollection), or null when it has no title. */
export function fromAniList(e: Json, kind: ListKind): ListEntry | null {
  const media = obj(e.media)
  const title = obj(media.title)
  const name = str(title.english) ?? str(title.romaji) ?? str(title.native)
  if (!name) return null
  const cover = obj(media.coverImage)
  const status = ANILIST_STATUS[String(e.status)]
  const score = typeof e.score === 'number' && e.score > 0 ? e.score : undefined
  const alt = [title.romaji, title.english, title.native, ...(Array.isArray(media.synonyms) ? media.synonyms : [])]
    .map(str).filter((t): t is string => !!t && t !== name)
  return {
    kind,
    category: kind === 'anime' ? 'anime' : media.format === 'NOVEL' ? 'light_novels' : comicCategory(str(media.countryOfOrigin)),
    id: typeof media.idMal === 'number' ? media.idMal : undefined,
    anilistId: typeof media.id === 'number' ? media.id : undefined,
    title: name,
    altTitles: [...new Set(alt)],
    cover: str(cover.extraLarge) ?? str(cover.large),
    totalEpisodes: count(media.episodes),
    watched: kind === 'anime' ? count(e.progress) : undefined,
    totalChapters: count(media.chapters),
    totalVolumes: count(media.volumes),
    readChapters: kind === 'manga' ? count(e.progress) : undefined,
    readVolumes: count(e.progressVolumes),
    score,
    status: status ? statusWords(kind, status) : undefined,
    startDate: formatFuzzyDate(obj(e.startedAt) as FuzzyDate),
    finishDate: formatFuzzyDate(obj(e.completedAt) as FuzzyDate),
    timesConsumed: typeof e.repeat === 'number' && e.repeat > 0 ? e.repeat : undefined,
    notes: str(e.notes),
  }
}

const MAL_STATUS: Record<number, Parameters<typeof statusWords>[1]> = { 1: 'current', 2: 'completed', 3: 'paused', 4: 'dropped', 6: 'planning' }

/**
 * A MyAnimeList list entry as its list page loads it, or null when it has no title.
 * Its dates are written the way the user set them up to show, so they're
 * left out rather than guessed.
 */
export function fromMal(e: Json, kind: ListKind): ListEntry | null {
  const p = kind === 'anime' ? 'anime' : 'manga'
  const type = str(e[`${p}_media_type_string`]) ?? ''
  const name = str(e[`${p}_title`])
  if (!name) return null
  const english = str(e[kind === 'anime' ? 'anime_title_eng' : 'manga_english'])
  const status = MAL_STATUS[Number(e.status)]
  const image = str(e[`${p}_image_path`])
  return {
    kind,
    category: kind === 'anime' ? 'anime' : /novel/i.test(type) ? 'light_novels' : type === 'Manhwa' ? 'manhwa' : type === 'Manhua' ? 'manhua' : 'manga',
    id: typeof e[`${p}_id`] === 'number' ? (e[`${p}_id`] as number) : undefined,
    title: name,
    altTitles: english && english !== name ? [english] : [],
    // The list shows a small copy ("/r/192x272/"): the full one is the same path without it.
    cover: image?.replace(/\/r\/\d+x\d+\//, '/').replace(/\?s=.*$/, ''),
    totalEpisodes: count(e.anime_num_episodes),
    watched: count(e.num_watched_episodes),
    totalChapters: count(e.manga_num_chapters),
    totalVolumes: count(e.manga_num_volumes),
    readChapters: count(e.num_read_chapters),
    readVolumes: count(e.num_read_volumes),
    score: typeof e.score === 'number' && e.score > 0 ? e.score : undefined,
    status: status ? statusWords(kind, status) : undefined,
    tags: str(e.tags)?.split(',').map((s) => s.trim()).filter(Boolean),
    notes: str(e.notes),
  }
}

const SHIKIMORI_STATUS: Record<string, Parameters<typeof statusWords>[1]> = {
  watching: 'current', rewatching: 'current', completed: 'completed', on_hold: 'paused', dropped: 'dropped', planned: 'planning',
}
const SHIKIMORI_SITE = 'https://shikimori.io'

/** Which comics library a Shikimori or Kitsu kind goes to. */
function comicKind(kind?: string): ListCategory {
  const k = (kind ?? '').toLowerCase()
  return /novel/.test(k) ? 'light_novels' : k === 'manhwa' ? 'manhwa' : k === 'manhua' ? 'manhua' : 'manga'
}

/** A Shikimori user rate (anime_rates / manga_rates), or null when it has no title. */
export function fromShikimori(e: Json, kind: ListKind): ListEntry | null {
  const media = obj(kind === 'anime' ? e.anime : e.manga)
  const name = str(media.name)
  if (!name) return null
  const russian = str(media.russian)
  const image = str(obj(media.image).original)
  const status = SHIKIMORI_STATUS[String(e.status)]
  return {
    kind,
    category: kind === 'anime' ? 'anime' : comicKind(str(media.kind)),
    id: typeof media.id === 'number' ? media.id : undefined,
    title: name,
    altTitles: russian && russian !== name ? [russian] : [],
    cover: image && !image.includes('missing') ? (image.startsWith('/') ? SHIKIMORI_SITE + image : image).replace(/\?\d+$/, '') : undefined,
    totalEpisodes: count(media.episodes),
    watched: kind === 'anime' ? count(e.episodes) : undefined,
    totalChapters: count(media.chapters),
    totalVolumes: count(media.volumes),
    readChapters: kind === 'manga' ? count(e.chapters) : undefined,
    readVolumes: kind === 'manga' ? count(e.volumes) : undefined,
    score: typeof e.score === 'number' && e.score > 0 ? e.score : undefined,
    status: status ? statusWords(kind, status) : undefined,
    timesConsumed: typeof e.rewatches === 'number' && e.rewatches > 0 ? e.rewatches : undefined,
    notes: str(e.text),
  }
}

const KITSU_STATUS: Record<string, Parameters<typeof statusWords>[1]> = {
  current: 'current', completed: 'completed', on_hold: 'paused', dropped: 'dropped', planned: 'planning',
}

/** A Kitsu library entry with its anime or manga under `media`, or null when it has no title. */
export function fromKitsu(e: Json, kind: ListKind): ListEntry | null {
  const media = obj(e.media)
  const titles = obj(media.titles)
  const name = str(titles.en) ?? str(media.canonicalTitle) ?? str(titles.en_jp) ?? str(titles.ja_jp)
  if (!name) return null
  const alt = [media.canonicalTitle, titles.en_jp, titles.ja_jp, ...(Array.isArray(media.abbreviatedTitles) ? media.abbreviatedTitles : [])]
    .map(str).filter((t): t is string => !!t && t !== name)
  const poster = obj(media.posterImage)
  const status = KITSU_STATUS[String(e.status)]
  const twenty = typeof e.ratingTwenty === 'number' && e.ratingTwenty > 0 ? e.ratingTwenty : undefined
  return {
    kind,
    category: kind === 'anime' ? 'anime' : comicKind(str(media.subtype)),
    title: name,
    altTitles: [...new Set(alt)],
    cover: str(poster.large) ?? str(poster.original) ?? str(poster.medium),
    totalEpisodes: count(media.episodeCount),
    watched: kind === 'anime' ? count(e.progress) : undefined,
    totalChapters: count(media.chapterCount),
    totalVolumes: count(media.volumeCount),
    readChapters: kind === 'manga' ? count(e.progress) : undefined,
    // Kitsu rates out of 20.
    score: twenty ? twenty / 2 : undefined,
    status: status ? statusWords(kind, status) : undefined,
    startDate: normalizeDate(str(e.startedAt)),
    finishDate: status === 'completed' ? normalizeDate(str(e.finishedAt)) : undefined,
    timesConsumed: typeof e.reconsumeCount === 'number' && e.reconsumeCount > 0 ? e.reconsumeCount : undefined,
    notes: str(e.notes),
  }
}

export function toItem(p: ListEntry): Item {
  const rating = p.score && p.score > 0 ? Math.max(0.5, Math.min(5, p.score / 2)) : undefined
  const base: Item = {
    id: crypto.randomUUID(),
    categoryId: p.category ?? (p.kind === 'anime' ? 'anime' : 'manga'),
    title: p.title,
    createdAt: Date.now(),
    alternativeTitles: p.altTitles.length ? Array.from(new Set(p.altTitles)) : undefined,
    cover: p.cover,
    rating,
    finishedAt: normalizeDate(p.finishDate),
    startDate: normalizeDate(p.startDate),
    tags: p.tags && p.tags.length ? p.tags : undefined,
    notes: p.notes,
  }
  if (p.kind === 'anime') {
    base.totalEpisodes = p.totalEpisodes && p.totalEpisodes !== '0' ? p.totalEpisodes : undefined
    base.episodesWatched = p.watched && p.watched !== '0' ? p.watched : undefined
    base.watchStatus = p.status ? MAL_ANIME_STATUS[p.status] ?? 'plan_to_watch' : 'plan_to_watch'
    if (p.anilistId) base.anilistId = p.anilistId
  } else {
    base.totalChapters = p.totalChapters && p.totalChapters !== '0' ? p.totalChapters : undefined
    base.totalVolumes = p.totalVolumes && p.totalVolumes !== '0' ? p.totalVolumes : undefined
    base.chaptersRead = p.readChapters && p.readChapters !== '0' ? p.readChapters : undefined
    base.volumesRead = p.readVolumes && p.readVolumes !== '0' ? p.readVolumes : undefined
    base.mangaStatus = p.status ? MAL_MANGA_STATUS[p.status] ?? 'plan_to_read' : 'plan_to_read'
  }
  return base
}
