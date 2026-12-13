// Filtering, sorting and grouping of a library's items, plus the option
// lists the top bar offers for them.

import { createElement, type ReactNode } from 'react'
import { CompactIcon, GridIcon, ListIcon } from '../icons'
import type { AnyItem, CategoryId, GameStatus, Platform } from '../types'
import { ANIME_STATUS_OPTIONS, MANGA_STATUS_OPTIONS, OWN_STATUS_OPTIONS, SERIES_STATUS_OPTIONS, getGameStatusRank, parseDurationToSeconds } from '../types'
import { expandTagSelection } from '../utils/tags'
import { compareSaga } from '../utils/saga'
import { t, tk } from '../i18n'
import { parsePrice } from '../collectibles/money'
import { cardValue } from '../collectibles/cards'

export type Layout = 'list' | 'grid' | 'compact' | 'kanban' | 'timeline' | 'diary'
export type GroupBy = 'none' | 'year' | 'decade' | 'status' | 'rating'
export type SortBy =
  | 'alpha' | 'recent' | 'rating' | 'custom'
  | 'time' | 'status' | 'releaseAsc' | 'releaseDesc'
  | 'yearAsc' | 'yearDesc' | 'duration' | 'ownStatus' | 'value'
  | 'episodes' | 'animeStatus' | 'seriesStatus'
  | 'chapters' | 'mangaStatus'
  | 'artist' | 'saga'

export function getUniqueTags(list: AnyItem[]): string[] {
  const set = new Set<string>()
  list.forEach((i) => i.tags?.forEach((t) => set.add(t)))
  return Array.from(set).sort()
}

export function compareDates(a?: string, b?: string, asc = true): number {
  if (!a && !b) return 0
  if (!a) return 1
  if (!b) return -1
  const da = new Date(a).getTime()
  const db = new Date(b).getTime()
  return asc ? da - db : db - da
}

// Items without a key land in the "Unknown" bucket at the end.
export interface Bucket { key: string; label: string; list: AnyItem[] }
export function groupItems(list: AnyItem[], by: 'year' | 'decade' | 'status' | 'rating', categoryId: string): Bucket[] {
  const buckets = new Map<string, Bucket>()
  const putIn = (key: string, label: string, it: AnyItem) => {
    if (!buckets.has(key)) buckets.set(key, { key, label, list: [] })
    buckets.get(key)!.list.push(it)
  }
  // `||` (not `??`) so unset-but-empty-string year fields fall through
  // to the next candidate instead of pinning to '' and returning NaN.
  const yearOf = (it: AnyItem): number => {
    const raw = it.releaseYear
      || it.seasonYear
      || it.startYear
      || (it.airedFrom ? it.airedFrom.slice(0, 4) : '')
      || (it.releaseDate ? it.releaseDate.slice(0, 4) : '')
      || ''
    return parseInt(String(raw), 10)
  }
  for (const it of list) {
    if (by === 'year') {
      const y = yearOf(it)
      if (!isNaN(y) && y >= 1000 && y <= 3000) putIn(String(y), String(y), it)
      else putIn('_unknown', t('Unknown year'), it)
    } else if (by === 'decade') {
      const y = yearOf(it)
      if (!isNaN(y) && y >= 1000 && y <= 3000) {
        const d = Math.floor(y / 10) * 10
        putIn(String(d), `${d}s`, it)
      } else putIn('_unknown', t('Unknown decade'), it)
    } else if (by === 'status') {
      const v = it.gameStatus ?? it.watchStatus ?? it.seriesStatus ?? it.mangaStatus ?? it.bookStatus ?? it.visualNovelStatus
        ?? (categoryId === 'peliculas' ? (it.consumed ? 'watched' : 'unwatched')
          : categoryId === 'musica' ? (it.consumed ? 'listened' : 'unlistened') : '')
      const key = String(v || '_unknown')
      const label = key === '_unknown' ? t('No status') : key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      putIn(key, label, it)
    } else if (by === 'rating') {
      const r = it.rating ?? 0
      if (!r) putIn('_unknown', t('Unrated'), it)
      else {
        const key = String(Math.floor(r))
        putIn(key, `★ ${key}${r % 1 === 0.5 ? '.5' : ''}+`, it)
      }
    }
  }
  const arr = Array.from(buckets.values())
  arr.sort((a, b) => {
    if (a.key === '_unknown') return 1
    if (b.key === '_unknown') return -1
    const an = parseInt(a.key, 10)
    const bn = parseInt(b.key, 10)
    if (!isNaN(an) && !isNaN(bn)) return by === 'rating' ? bn - an : an - bn
    return a.label.localeCompare(b.label)
  })
  return arr
}

export function pickYear(i: AnyItem): number {
  const first = i.releaseYear || i.seasonYear || i.startYear
    || (i.airedFrom ? i.airedFrom.slice(0, 4) : '')
    || (i.releaseDate ? i.releaseDate.slice(0, 4) : '')
  const n = parseInt(first || '', 10)
  return isNaN(n) ? 0 : n
}

// Total runtime in seconds across categories.
export function pickDuration(i: AnyItem): number {
  if (i.tracks && i.tracks.length > 0) {
    return i.tracks.reduce((acc: number, t) => acc + parseDurationToSeconds(t.duration), 0)
  }
  const movieMin = parseInt(i.duration || '', 10)
  if (!isNaN(movieMin) && movieMin > 0) return movieMin * 60
  const eps = parseInt(i.episodesWatched || i.totalEpisodes || '', 10)
  const epDur = parseInt(i.episodeDuration || '', 10)
  if (!isNaN(eps) && !isNaN(epDur) && eps > 0 && epDur > 0) return eps * epDur * 60
  return 0
}

export function statusRank<T extends string>(value: T | undefined, fallback: T, options: readonly { value: T }[]): number {
  const v = (value || fallback) as T
  const idx = options.findIndex((o) => o.value === v)
  return idx < 0 ? options.length : idx
}

export type FolderSort = 'alpha' | 'recent' | 'count'
export type ArtistSort = 'yearDesc' | 'yearAsc' | 'recent' | 'alpha' | 'rating' | 'duration'

export const FOLDER_SORTS: { value: FolderSort; label: string }[] = [
  { value: 'alpha', label: tk('Alphabetical') },
  { value: 'recent', label: tk('Most recent') },
  { value: 'count', label: tk('Most items') },
]
export const ARTIST_SORTS: { value: ArtistSort; label: string }[] = [
  { value: 'yearDesc', label: tk('Release year ↓') },
  { value: 'yearAsc', label: tk('Release year ↑') },
  { value: 'recent', label: tk('Most recent') },
  { value: 'alpha', label: tk('Alphabetical') },
  { value: 'rating', label: tk('Rating') },
  { value: 'duration', label: tk('Duration (longest)') },
]
export const FOLDER_LAYOUTS: { value: 'grid' | 'list' | 'compact'; label: string; icon: ReactNode }[] = [
  { value: 'grid', label: tk('Grid'), icon: createElement(GridIcon) },
  { value: 'list', label: tk('List'), icon: createElement(ListIcon) },
  { value: 'compact', label: tk('Compact'), icon: createElement(CompactIcon) },
]

export function sortFolders<T extends { name: string; createdAt?: number }>(list: T[], mode: FolderSort, count: (x: T) => number): T[] {
  return [...list].sort((a, b) =>
    mode === 'recent' ? (b.createdAt ?? 0) - (a.createdAt ?? 0)
    : mode === 'count' ? count(b) - count(a) || a.name.localeCompare(b.name)
    : a.name.localeCompare(b.name))
}

export const GROUP_OPTIONS: { value: GroupBy; label: string }[] = [
  { value: 'none', label: tk('No grouping') },
  { value: 'year', label: tk('By year') },
  { value: 'decade', label: tk('By decade') },
  { value: 'status', label: tk('By status') },
  { value: 'rating', label: tk('By rating') },
]

// Sort choices offered for a library, in the order the top bar lists them.
export function sortOptionsFor(categoryId: CategoryId, inCollection: boolean): { value: SortBy; label: string }[] {
  const base: { value: SortBy; label: string }[] = [
    { value: 'recent', label: tk('Most recent') },
    { value: 'alpha', label: tk('Alphabetical') },
    { value: 'rating', label: tk('Rating') },
    { value: 'custom', label: inCollection ? tk('Manual order') : tk('Custom order') },
  ]
  const yearSorts: { value: SortBy; label: string }[] = [
    { value: 'yearAsc', label: tk('Year ↑') },
    { value: 'yearDesc', label: tk('Year ↓') },
  ]
  switch (categoryId) {
    case 'videojuegos': return [...base, { value: 'time', label: tk('Time played') }, { value: 'status', label: tk('Status') }, { value: 'releaseAsc', label: tk('Release date ↑') }, { value: 'releaseDesc', label: tk('Release date ↓') }]
    case 'musica': return [...base, { value: 'artist', label: tk('By artist') }, ...yearSorts, { value: 'duration', label: tk('Duration (longest)') }]
    case 'peliculas': return [...base, ...yearSorts, { value: 'duration', label: tk('Runtime (longest)') }]
    case 'series': return [...base, { value: 'seriesStatus', label: tk('Status') }, { value: 'episodes', label: tk('Episodes watched') }, ...yearSorts]
    case 'anime':
    case 'donghua': return [...base, { value: 'animeStatus', label: tk('Status') }, { value: 'episodes', label: tk('Episodes watched') }, ...yearSorts]
    case 'manga':
    case 'manhwa':
    case 'manhua':
    case 'comics_west':
    case 'light_novels': return [...base, { value: 'mangaStatus', label: tk('Status') }, { value: 'chapters', label: tk('Chapters read') }]
    case 'libros': return [...base, { value: 'saga', label: tk('By series') }, ...yearSorts]
    case 'board_games': return [...base, { value: 'ownStatus', label: tk('Status') }, ...yearSorts, { value: 'value', label: tk('Price paid') }]
    case 'figures': return [...base, { value: 'ownStatus', label: tk('Status') }, { value: 'releaseAsc', label: tk('Release date ↑') }, { value: 'releaseDesc', label: tk('Release date ↓') }, { value: 'value', label: tk('Price paid') }]
    case 'tcg_cards': return [...base, { value: 'ownStatus', label: tk('Status') }, { value: 'value', label: tk('Market value') }]
    default: return base
  }
}

function worth(it: AnyItem): number {
  return it.categoryId === 'tcg_cards' ? cardValue(it) : parsePrice(it.pricePaid) ?? 0
}

export function filterAndSort<T extends AnyItem>(list: T[], search: string, filterTags: string[], filterStatus: GameStatus[], filterPlatforms: Platform[], filterGenres: string[], sortBy: SortBy | null, customOrder: string[] = [], minRating = 0, tagTree?: Record<string, string>): T[] {
  filterTags = expandTagSelection(filterTags, tagTree)
  let result = list
  if (search.trim()) {
    const q = search.trim().toLowerCase()
    result = result.filter((i) => {
      if (i.title.toLowerCase().includes(q)) return true
      if (i.alternativeTitles?.some((a: string) => a.toLowerCase().includes(q))) return true
      if (i.artist?.toLowerCase().includes(q)) return true
      return false
    })
  }
  if (filterTags.length > 0) result = result.filter((i) => i.tags?.some((t: string) => filterTags.includes(t)))
  if (filterStatus.length > 0) result = result.filter((i) => filterStatus.includes(i.gameStatus || 'backlog'))
  if (filterPlatforms.length > 0) result = result.filter((i) => i.platforms?.some((p: string) => filterPlatforms.includes(p)))
  if (filterGenres.length > 0) result = result.filter((i) => i.genres?.some((g: string) => filterGenres.includes(g)))
  if (minRating > 0) result = result.filter((i) => (i.rating ?? 0) >= minRating)
  if (!sortBy) return result
  const arr = [...result]
  if (sortBy === 'alpha') arr.sort((a, b) => a.title.localeCompare(b.title))
  else if (sortBy === 'recent') arr.sort((a, b) => b.createdAt - a.createdAt)
  else if (sortBy === 'rating') arr.sort((a, b) => (b.rating || 0) - (a.rating || 0))
  else if (sortBy === 'time') arr.sort((a, b) => parseFloat(b.playTime || '0') - parseFloat(a.playTime || '0'))
  else if (sortBy === 'status') arr.sort((a, b) => getGameStatusRank(b.gameStatus) - getGameStatusRank(a.gameStatus))
  else if (sortBy === 'releaseAsc') arr.sort((a, b) => compareDates(a.releaseDate, b.releaseDate, true))
  else if (sortBy === 'releaseDesc') arr.sort((a, b) => compareDates(a.releaseDate, b.releaseDate, false))
  else if (sortBy === 'yearAsc') arr.sort((a, b) => (pickYear(a) || 9999) - (pickYear(b) || 9999))
  else if (sortBy === 'yearDesc') arr.sort((a, b) => pickYear(b) - pickYear(a))
  else if (sortBy === 'ownStatus') arr.sort((a, b) => statusRank(a.ownStatus, 'owned', OWN_STATUS_OPTIONS) - statusRank(b.ownStatus, 'owned', OWN_STATUS_OPTIONS))
  // Cards by what they're worth (market price × copies), the rest by what you paid.
  else if (sortBy === 'value') arr.sort((a, b) => worth(b) - worth(a))
  else if (sortBy === 'duration') arr.sort((a, b) => pickDuration(b) - pickDuration(a))
  else if (sortBy === 'episodes') arr.sort((a, b) => (parseInt(b.episodesWatched || '0', 10) || 0) - (parseInt(a.episodesWatched || '0', 10) || 0))
  else if (sortBy === 'animeStatus') arr.sort((a, b) => statusRank(a.watchStatus, 'plan_to_watch', ANIME_STATUS_OPTIONS) - statusRank(b.watchStatus, 'plan_to_watch', ANIME_STATUS_OPTIONS))
  else if (sortBy === 'seriesStatus') arr.sort((a, b) => statusRank(a.seriesStatus, 'plan_to_watch', SERIES_STATUS_OPTIONS) - statusRank(b.seriesStatus, 'plan_to_watch', SERIES_STATUS_OPTIONS))
  else if (sortBy === 'chapters') arr.sort((a, b) => (parseInt(b.chaptersRead || '0', 10) || 0) - (parseInt(a.chaptersRead || '0', 10) || 0))
  else if (sortBy === 'mangaStatus') arr.sort((a, b) => statusRank(a.mangaStatus, 'plan_to_read', MANGA_STATUS_OPTIONS) - statusRank(b.mangaStatus, 'plan_to_read', MANGA_STATUS_OPTIONS))
  else if (sortBy === 'artist') arr.sort((a, b) => (a.artist || '').localeCompare(b.artist || ''))
  else if (sortBy === 'saga') arr.sort(compareSaga)
  else if (sortBy === 'custom') {
    const idx = new Map(customOrder.map((id, i) => [id, i]))
    arr.sort((a, b) => (idx.has(a.id) ? idx.get(a.id)! : Infinity) - (idx.has(b.id) ? idx.get(b.id)! : Infinity))
  }
  return arr
}
