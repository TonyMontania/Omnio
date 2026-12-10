// Series from the user's own Komga or Kavita server, turned into library
// items. The server's library names pick Omnio's library (a "Manhwa" or
// "Webtoons" library goes to Manhwa, "Comics" to Western Comics), and so
// do Komga's language and webtoon reading direction. Progress comes as
// books read: volumes for manga, issues for comics.

import type { AnyItem, CategoryId } from '../types'
import type { PublicationStatus } from '../types/entities'
import { statusFields } from './appImports'
import { libraryOf } from './tachibkImport'
import type { StatusTone } from './statusUniversal'

export type ReadingServerKind = 'komga' | 'kavita'
export interface ReadingServerConnection { kind: ReadingServerKind; url: string; key: string }

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const strs = (v: unknown) => list(v).map(str).filter((x): x is string => !!x)
const day = (v: unknown) => { const s = str(v); return s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : undefined }

function newItem(category: CategoryId, title: string, rest: Partial<AnyItem>): AnyItem {
  const clean = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)))
  return { id: crypto.randomUUID(), categoryId: category, title, createdAt: Date.now(), ...clean } as AnyItem
}

const isComic = (c: CategoryId) => c === 'comics_west'

/** Books read go to issues for comics and to volumes for everything else. */
function progress(category: CategoryId, read?: number, total?: number): Partial<AnyItem> {
  const r = read && read > 0 ? String(read) : undefined
  const t = total && total > 0 ? String(total) : undefined
  return isComic(category) ? { chaptersRead: r, totalChapters: t } : { volumesRead: r, totalVolumes: t }
}

// -- Komga -------------------------------------------------------------------

const KOMGA_STATUS: Record<string, PublicationStatus> = { ENDED: 'finished', ONGOING: 'publishing', ABANDONED: 'cancelled', HIATUS: 'hiatus' }

export function readKomga(raw: unknown): AnyItem[] {
  const data = obj(raw)
  const libraryName = new Map(list(data.libraries).map((l) => [str(obj(l).id), str(obj(l).name) ?? '']))
  return list(data.series).flatMap((s): AnyItem[] => {
    const x = obj(s)
    const meta = obj(x.metadata)
    const books = obj(x.booksMetadata)
    const title = str(meta.title) ?? str(x.name)
    if (!title) return []
    let category = libraryOf([libraryName.get(str(x.libraryId)) ?? ''])
    const lang = str(meta.language)?.toLowerCase() ?? ''
    if (category === 'manga' && (lang.startsWith('ko') || meta.readingDirection === 'WEBTOON')) category = 'manhwa'
    else if (category === 'manga' && lang.startsWith('zh')) category = 'manhua'
    const total = num(x.booksCount) ?? 0
    const read = num(x.booksReadCount) ?? 0
    const started = read > 0 || (num(x.booksInProgressCount) ?? 0) > 0
    const pub = KOMGA_STATUS[str(meta.status) ?? '']
    const tone: StatusTone = total > 0 && read >= total && pub !== 'publishing' ? 'done' : started ? 'progress' : 'planned'
    const people = list(books.authors).map(obj)
    const byRole = (...roles: string[]) => [...new Set(people.filter((p) => roles.includes(str(p.role) ?? '')).map((p) => str(p.name)).filter((n): n is string => !!n))]
    return [newItem(category, title, {
      mangaDescription: str(meta.summary) ?? str(books.summary),
      authors: byRole('writer', 'author', 'story'),
      mangaArtists: byRole('penciller', 'artist', 'inker', 'art'),
      genres: strs(meta.genres),
      tags: strs(meta.tags),
      publisher: str(meta.publisher),
      pubStatus: pub,
      releaseDate: day(books.releaseDate),
      alternativeTitles: list(meta.alternateTitles).map((a) => str(obj(a).title)).filter((t): t is string => !!t && t !== title),
      ...progress(category, read, num(meta.totalBookCount) ?? (pub === 'finished' ? total : undefined)),
      ...statusFields(category, tone),
    })]
  })
}

// -- Kavita ------------------------------------------------------------------

export function readKavita(raw: unknown): AnyItem[] {
  const data = obj(raw)
  const libraryName = new Map(list(data.libraries).map((l) => [num(obj(l).id), str(obj(l).name) ?? '']))
  return list(data.series).flatMap((s): AnyItem[] => {
    const x = obj(s)
    const title = str(x.localizedName) ?? str(x.name)
    if (!title) return []
    const category = libraryOf([str(x.libraryName) ?? libraryName.get(num(x.libraryId)) ?? ''])
    const pages = num(x.pages) ?? 0
    const read = num(x.pagesRead) ?? 0
    const tone: StatusTone = pages > 0 && read >= pages ? 'done' : read > 0 ? 'progress' : 'planned'
    const rating = num(x.userRating)
    return [newItem(category, title, {
      alternativeTitles: [str(x.name), str(x.originalName)].filter((t): t is string => !!t && t !== title),
      // Kavita rates out of 5, like Omnio.
      rating: rating && rating > 0 ? Math.round(Math.min(5, rating) * 2) / 2 : undefined,
      finishedAt: tone === 'done' ? day(x.latestReadDate) : undefined,
      ...statusFields(category, tone),
    })]
  })
}

export const readReadingServer = (kind: ReadingServerKind, raw: unknown) => (kind === 'komga' ? readKomga(raw) : readKavita(raw))
