// Libraries from other tracker apps, so moving to Omnio is one file:
// - Yamtrack's CSV (its export and import format: one row a title, season
//   or episode, with source, type, status, score, dates and progress).
// - Tonkatsu Box's collections (.xcollx; .xcoll too when it carries the
//   titles). A light .xcoll only lists catalogue ids, which can't be named
//   without those catalogues' keys, so its titles are counted, not guessed.

import type { AnyItem, CategoryId } from '../types'
import { patchItemStatus, type StatusTone } from './statusUniversal'
import { parseCsv } from './csv'
import { comicCategory } from './listImport'

export interface AppImport {
  items: AnyItem[]
  /** Titles the file only names by an id: left out. */
  unnamed: number
  /** Novels and other things no library takes yet. */
  skipped: number
}

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' ? String(v) : undefined)
const num = (v: unknown): number | undefined => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN
  return Number.isFinite(n) ? n : undefined
}

/** The value each library uses for a kind of status. */
const STATUS_VALUES: Partial<Record<CategoryId, Record<StatusTone, string>>> = {
  videojuegos: { planned: 'backlog', progress: 'playing', done: 'completed', paused: 'backlog', dropped: 'dropped' },
  peliculas: { planned: 'unwatched', progress: 'unwatched', done: 'watched', paused: 'unwatched', dropped: 'unwatched' },
  musica: { planned: 'unlistened', progress: 'unlistened', done: 'listened', paused: 'unlistened', dropped: 'unlistened' },
  series: { planned: 'plan_to_watch', progress: 'watching', done: 'completed', paused: 'paused', dropped: 'dropped' },
  anime: { planned: 'plan_to_watch', progress: 'watching', done: 'completed', paused: 'paused', dropped: 'dropped' },
  libros: { planned: 'plan_to_read', progress: 'reading', done: 'completed', paused: 'paused', dropped: 'dropped' },
  visual_novels: { planned: 'plan_to_play', progress: 'playing', done: 'completed', paused: 'paused', dropped: 'dropped' },
}
const COMICS = { planned: 'plan_to_read', progress: 'reading', done: 'completed', paused: 'paused', dropped: 'dropped' }

export function statusFields(category: CategoryId, tone: StatusTone): Partial<AnyItem> {
  const values = STATUS_VALUES[category] ?? (['manga', 'manhwa', 'manhua', 'comics_west', 'light_novels'].includes(category) ? COMICS : undefined)
  return values ? patchItemStatus(category, values[tone]) : {}
}

/** Out of 10 → Omnio's 5 stars, in halves. */
const stars = (score?: number) => (score && score > 0 ? Math.max(0.5, Math.min(5, Math.round(score) / 2)) : undefined)
const day = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : undefined)
const unixDay = (n?: number) => (n && n > 0 ? new Date(n * 1000).toISOString().slice(0, 10) : undefined)

function newItem(category: CategoryId, title: string, rest: Partial<AnyItem>): AnyItem {
  const clean = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)))
  return { id: crypto.randomUUID(), categoryId: category, title, createdAt: Date.now(), ...clean } as AnyItem
}

/** Where progress goes in each library: episodes, chapters or pages. */
function progressFields(category: CategoryId, n?: number): Partial<AnyItem> {
  if (!n || n <= 0) return {}
  const v = String(n)
  if (category === 'anime' || category === 'series') return { episodesWatched: v }
  if (['manga', 'manhwa', 'manhua', 'comics_west', 'light_novels'].includes(category)) return { chaptersRead: v }
  return {}
}

// -- Yamtrack ----------------------------------------------------------------

const YAMTRACK_TYPES: Record<string, CategoryId> = {
  tv: 'series', movie: 'peliculas', anime: 'anime', manga: 'manga', game: 'videojuegos', book: 'libros', comic: 'comics_west',
}
const YAMTRACK_STATUS: Record<string, StatusTone> = {
  'completed': 'done', 'in progress': 'progress', 'planning': 'planned', 'paused': 'paused', 'dropped': 'dropped',
}

export function isYamtrackCsv(text: string): boolean {
  const head = text.slice(0, 400).toLowerCase()
  return head.includes('media_type') && head.includes('source') && head.includes('status')
}

export function readYamtrack(text: string): AppImport {
  const rows = parseCsv(text)
  const [header, ...body] = rows
  if (!header) return { items: [], unnamed: 0, skipped: 0 }
  const col = (name: string) => header.findIndex((h) => h.trim().toLowerCase() === name)
  const at = (row: string[], name: string) => { const i = col(name); return i >= 0 ? row[i]?.trim() || undefined : undefined }
  const items: AnyItem[] = []
  const shows = new Map<string, AnyItem>()
  const episodes = new Map<string, number>()
  let unnamed = 0
  let skipped = 0
  for (const row of body) {
    if (!row.some((c) => c.trim())) continue
    const type = at(row, 'media_type')?.toLowerCase() ?? ''
    const key = `${at(row, 'source')}:${at(row, 'media_id') ?? at(row, 'title')}`
    // Episodes and seasons count towards their show.
    if (type === 'episode') { episodes.set(key, (episodes.get(key) ?? 0) + 1); continue }
    if (type === 'season') continue
    const category = YAMTRACK_TYPES[type]
    if (!category) { skipped++; continue }
    const title = at(row, 'title')
    if (!title) { unnamed++; continue }
    const tone = YAMTRACK_STATUS[at(row, 'status')?.toLowerCase() ?? ''] ?? 'planned'
    const item = newItem(category, title, {
      cover: at(row, 'image'),
      rating: stars(num(at(row, 'score'))),
      notes: at(row, 'notes'),
      startDate: day(at(row, 'start_date')),
      finishedAt: tone === 'done' ? day(at(row, 'end_date')) : undefined,
      ...statusFields(category, tone),
      ...progressFields(category, num(at(row, 'progress'))),
    })
    if (type === 'tv') shows.set(key, item)
    items.push(item)
  }
  for (const [key, n] of episodes) {
    const show = shows.get(key)
    if (show && !show.episodesWatched) show.episodesWatched = String(n)
  }
  return { items, unnamed, skipped }
}

// -- Tonkatsu Box ------------------------------------------------------------

const TONKATSU_STATUS: Record<string, StatusTone> = {
  not_started: 'planned', planned: 'planned', ignored: 'planned', in_progress: 'progress', replaying: 'progress', completed: 'done', dropped: 'dropped',
}

export function isTonkatsuCollection(data: unknown): boolean {
  const d = obj(data)
  return Array.isArray(d.items) && (d.format === 'light' || d.format === 'full') && typeof d.version === 'number'
}

const listOf = (v: unknown) => (Array.isArray(v) ? v.map(obj) : [])
const stringList = (v: unknown): string[] | undefined => {
  if (Array.isArray(v)) return v.map(str).filter((s): s is string => !!s)
  const s = str(v)
  if (!s) return undefined
  // Stored either as a JSON list or joined with "|".
  if (s.startsWith('[')) { try { return stringList(JSON.parse(s)) } catch { return undefined } }
  return s.split('|').map((x) => x.trim()).filter(Boolean)
}
const httpsOf = (url?: string) => (url?.startsWith('//') ? `https:${url}` : url)
const tmdbImage = (url?: string) => (url?.startsWith('/') ? `https://image.tmdb.org/t/p/w500${url}` : url)
// IGDB covers come as small thumbnails; the big one is the same image.
const igdbCover = (url?: string) => httpsOf(url)?.replace('/t_thumb/', '/t_cover_big/')

export function readTonkatsu(data: unknown): AppImport {
  const d = obj(data)
  const media = obj(d.media)
  const find = (list: string, match: (m: Json) => boolean) => listOf(media[list]).find(match)
  const items: AnyItem[] = []
  let unnamed = 0
  let skipped = 0
  for (const it of listOf(d.items)) {
    const type = str(it.media_type)
    const id = num(it.external_id)
    const source = str(it.source)
    const sameSource = (m: Json, fallback: string) => (str(m.source) ?? fallback) === (source ?? fallback)
    let made: { category: CategoryId; title?: string; fields: Partial<AnyItem> } | null | undefined = null
    if (type === 'game') {
      const m = find('games', (x) => num(x.id) === id)
      made = m && { category: 'videojuegos', title: str(m.name), fields: { cover: igdbCover(str(m.cover_url)), description: str(m.summary), genres: stringList(m.genres), devs: stringList(m.developers), publishers: stringList(m.publishers) } }
    } else if (type === 'movie' || (type === 'animation' && num(it.platform_id) === 0)) {
      const m = find('movies', (x) => num(x.tmdb_id) === id)
      made = m && { category: 'peliculas', title: str(m.title), fields: { cover: tmdbImage(str(m.poster_url)), description: str(m.overview), genres: stringList(m.genres), releaseYear: str(m.release_year), directors: stringList(m.directors), studios: stringList(m.studios) } }
    } else if (type === 'tv_show' || type === 'animation') {
      const m = find('tv_shows', (x) => num(x.tmdb_id) === id && sameSource(x, 'tmdb'))
      made = m && { category: 'series', title: str(m.title), fields: { cover: tmdbImage(str(m.poster_url)), seriesDescription: str(m.overview), genres: stringList(m.genres), totalEpisodes: str(m.total_episodes), showrunners: stringList(m.creators) } }
    } else if (type === 'visual_novel') {
      const m = find('visual_novels', (x) => num(x.numeric_id) === id)
      made = m && { category: 'visual_novels', title: str(m.title), fields: { cover: str(m.image_url), description: str(m.description), alternativeTitles: stringList(m.alt_title), devs: stringList(m.developers), releaseDate: day(str(m.released)) } }
    } else if (type === 'anime') {
      const m = find('animes', (x) => num(x.id) === id && sameSource(x, 'anilist'))
      made = m && { category: 'anime', title: str(m.title_english) ?? str(m.title), fields: { cover: str(m.cover_url), animeDescription: str(m.description), genres: stringList(m.genres), studios: stringList(m.studios), totalEpisodes: str(m.episodes), alternativeTitles: [str(m.title), str(m.title_native)].filter((x): x is string => !!x) } }
    } else if (type === 'manga') {
      const m = find('mangas', (x) => num(x.id) === id && sameSource(x, 'anilist'))
      if (m && /novel/i.test(str(m.format) ?? '')) { skipped++; continue }
      made = m && { category: comicCategory(str(m.country_of_origin)) as CategoryId, title: str(m.title_english) ?? str(m.title), fields: { cover: str(m.cover_url), description: str(m.description), genres: stringList(m.genres), authors: stringList(m.authors), totalChapters: str(m.chapters), totalVolumes: str(m.volumes), alternativeTitles: [str(m.title), str(m.title_native)].filter((x): x is string => !!x) } }
    } else if (type === 'book') {
      const m = find('books', (x) => num(x.id) === id && sameSource(x, 'openLibrary'))
      made = m && { category: 'libros', title: str(m.title), fields: { cover: str(m.cover_url), description: str(m.description), authors: stringList(m.authors), totalPages: str(m.page_count), releaseYear: str(m.publish_year) } }
    } else if (type === 'audio') {
      const m = find('audio_items', (x) => num(x.id) === id)
      made = m && { category: 'musica', title: str(m.title), fields: { cover: str(m.cover_url), artist: stringList(m.artists)?.join(', '), genres: stringList(m.genres), releaseYear: str(m.release_year) } }
    } else if (type === 'custom') {
      skipped++
      continue
    } else {
      skipped++
      continue
    }
    if (!made?.title) { unnamed++; continue }
    const tone = TONKATSU_STATUS[str(it.status) ?? '']
    const category = made.category
    items.push(newItem(category, made.title, {
      ...made.fields,
      rating: stars(num(it.user_rating)),
      notes: str(it.user_comment) ?? str(it.comment),
      favorite: num(it.is_favorite) === 1 ? true : undefined,
      startDate: unixDay(num(it.started_at)),
      finishedAt: tone === 'done' ? unixDay(num(it.completed_at)) : undefined,
      tags: stringList(it.tag_names),
      ...(tone ? statusFields(category, tone) : statusFields(category, 'planned')),
      ...(category === 'series' || category === 'anime' ? progressFields(category, num(it.current_episode)) : {}),
    }))
  }
  return { items, unnamed, skipped }
}
