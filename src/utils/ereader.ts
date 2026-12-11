// Kobo and KOReader books (read in Rust from their databases) merged into
// the Books library: status and progress move forward only, reading time
// becomes reading sessions, highlights are added once.

import type { AnyItem, Highlight, ReadingSession } from '../types'

export type Ereader = 'kobo' | 'koreader'

export interface EreaderBook {
  key: string
  title: string
  authors: string[]
  /** 0 to 1. */
  percent?: number
  finished: boolean
  started: boolean
  pages?: number
  lastRead?: string
  isbn?: string
  publisher?: string
  series?: string
  seriesIndex?: string
  sessions: Omit<ReadingSession, 'id'>[]
  highlights: Omit<Highlight, 'id'>[]
}

type Json = Record<string, unknown>
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

export function fromKobo(raw: Json): EreaderBook | null {
  const title = str(raw.title)
  if (!title) return null
  const status = num(raw.readStatus) ?? 0
  const seconds = num(raw.seconds) ?? 0
  const lastRead = str(raw.lastRead)
  const highlights = list(raw.highlights).map((h) => h as Json).filter((h) => str(h.text) || str(h.note))
    .map((h) => ({ text: str(h.text) ?? '', note: str(h.note), addedAt: str(h.addedAt) }))
  return {
    key: `kobo:${str(raw.id) ?? title}`,
    title,
    authors: list(raw.authors).map(String),
    percent: status === 2 ? 1 : (num(raw.percent) ?? 0) / 100,
    finished: status === 2,
    started: status >= 1,
    lastRead,
    isbn: str(raw.isbn),
    publisher: str(raw.publisher),
    series: str(raw.series),
    seriesIndex: str(raw.seriesIndex),
    sessions: seconds >= 60 && lastRead ? [{ date: lastRead, minutes: Math.round(seconds / 60), source: 'kobo', total: true }] : [],
    highlights,
  }
}

/** KOReader keeps the series and number together: "Dune #1". */
function splitSeries(s?: string): { series?: string; seriesIndex?: string } {
  const m = /^(.*?)\s*#\s*([\d.]+)$/.exec(s ?? '')
  return m ? { series: m[1] || undefined, seriesIndex: m[2] } : { series: s }
}

export function fromKoreader(raw: Json): EreaderBook | null {
  const title = str(raw.title)
  if (!title) return null
  const days = list(raw.days).map((d) => d as Json)
  const pages = num(raw.pages) ?? num(days.at(-1)?.totalPages)
  const lastPage = num(days.at(-1)?.lastPage)
  const percent = pages ? Math.min(1, (lastPage ?? num(raw.pagesRead) ?? 0) / pages) : undefined
  const sessions = days.flatMap((d): EreaderBook['sessions'] => {
    const date = str(d.date)
    const minutes = Math.round((num(d.seconds) ?? 0) / 60)
    return date && minutes > 0 ? [{ date, minutes, pages: num(d.pages), source: 'koreader' }] : []
  })
  return {
    key: `koreader:${str(raw.id) ?? title}`,
    title,
    authors: list(raw.authors).map(String),
    percent,
    finished: (percent ?? 0) >= 0.99,
    started: sessions.length > 0,
    pages,
    lastRead: sessions.at(-1)?.date,
    ...splitSeries(str(raw.series)),
    sessions,
    highlights: [],
  }
}

/** KOReader's highlight export (Export highlights → JSON): one book or a list. */
export function readKoreaderHighlights(text: string): { title: string; author?: string; highlights: EreaderBook['highlights'] }[] {
  const data = JSON.parse(text) as unknown
  const docs = Array.isArray(data) ? data : Array.isArray((data as Json)?.documents) ? (data as Json).documents as unknown[] : [data]
  return docs.flatMap((d) => {
    const doc = (d ?? {}) as Json
    const title = str(doc.title)
    if (!title) return []
    const highlights = list(doc.entries).map((e) => e as Json).filter((e) => str(e.text) || str(e.note)).map((e) => {
      const time = num(e.time)
      return {
        text: str(e.text) ?? '',
        note: str(e.note),
        page: e.page != null ? String(e.page) : undefined,
        addedAt: time ? new Date(time * 1000).toISOString().slice(0, 10) : undefined,
      }
    })
    return [{ title, author: str(doc.author), highlights }]
  })
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')

/** The library book with the same title, preferring one by the same author. */
export function matchBook(items: AnyItem[], title: string, authors: string[]): AnyItem | undefined {
  const t = norm(title)
  const same = items.filter((i) => i.categoryId === 'libros' && norm(i.title) === t)
  const a = authors.map(norm)
  return same.find((i) => (i.authors ?? []).some((x) => a.some((y) => norm(x).includes(y) || y.includes(norm(x))))) ?? same[0]
}

const RANK: Record<string, number> = { plan_to_read: 0, reading: 1, paused: 1, dropped: 1, completed: 2 }

/** What an e-reader adds to a library book (or a new one when `item` is missing). */
export function ereaderPatch(item: AnyItem | undefined, b: EreaderBook): Partial<AnyItem> {
  const patch: Partial<AnyItem> = {}
  const current = item?.bookStatus ?? 'plan_to_read'
  if (b.finished && current !== 'completed') {
    patch.bookStatus = 'completed'
    patch.consumed = true
    if (!item?.finishedAt && b.lastRead) patch.finishedAt = b.lastRead
  } else if (b.started && (RANK[current] ?? 0) === 0) {
    patch.bookStatus = 'reading'
  }
  const total = Number(item?.totalPages) || b.pages
  if (!item?.totalPages && b.pages) patch.totalPages = String(b.pages)
  if (total && b.percent) {
    const read = Math.round(b.percent * total)
    if (read > (Number(item?.pagesRead) || 0)) patch.pagesRead = String(read)
  }
  if (b.sessions.length) {
    const source = b.sessions[0].source
    const kept = (item?.readingSessions ?? []).filter((s) => s.source !== source || (!s.total && !b.sessions.some((n) => n.date === s.date)))
    patch.readingSessions = [...kept, ...b.sessions.map((s) => ({ ...s, id: crypto.randomUUID() }))].sort((x, y) => x.date.localeCompare(y.date))
  }
  if (b.highlights.length) {
    const have = new Set((item?.highlights ?? []).map((h) => norm(h.text + (h.note ?? ''))))
    const fresh = b.highlights.filter((h) => !have.has(norm(h.text + (h.note ?? ''))))
    if (fresh.length) patch.highlights = [...(item?.highlights ?? []), ...fresh.map((h) => ({ ...h, id: crypto.randomUUID() }))]
  }
  if (!item) {
    Object.assign(patch, {
      title: b.title,
      authors: b.authors.length ? b.authors : undefined,
      isbn: b.isbn,
      publisher: b.publisher,
      saga: b.series,
      sagaIndex: b.series ? b.seriesIndex : undefined,
      bookFormat: 'ebook',
      bookStatus: patch.bookStatus ?? 'plan_to_read',
    })
  }
  return patch
}

/** Minutes as "12 h 30 min". */
export function formatMinutes(m: number): string {
  const h = Math.floor(m / 60)
  const rest = Math.round(m % 60)
  return h ? (rest ? `${h} h ${rest} min` : `${h} h`) : `${rest} min`
}

export function totalMinutes(sessions?: ReadingSession[]): number {
  return (sessions ?? []).reduce((n, s) => n + s.minutes, 0)
}

export interface SessionStats {
  minutes: number
  /** Days with a dated session (Kobo's running totals aren't days). */
  days: number
  pagesPerDay?: number
  pagesPerHour?: number
}

/** Totals and pace over a book's sessions, or over several books'. */
export function sessionStats(sessions: ReadingSession[] = []): SessionStats {
  const daily = sessions.filter((s) => !s.total)
  const withPages = daily.filter((s) => s.pages && s.minutes)
  const pages = withPages.reduce((n, s) => n + (s.pages ?? 0), 0)
  const pageMinutes = withPages.reduce((n, s) => n + s.minutes, 0)
  const pageDays = new Set(withPages.map((s) => s.date)).size
  return {
    minutes: totalMinutes(sessions),
    days: new Set(daily.map((s) => s.date)).size,
    pagesPerDay: pageDays ? Math.round(pages / pageDays) : undefined,
    pagesPerHour: pageMinutes ? Math.round((pages / pageMinutes) * 60) : undefined,
  }
}
