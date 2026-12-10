// Reading orders of comic events and story arcs: the issues to read, in
// order, across every series they cross. They come from a Metron story
// arc or from a list you paste, and you tick them off as you read.

import type { AnyItem } from '../types'
import type { MetronIssueHit } from './metron'

export interface ReadingOrderEntry {
  /** Stable within its order: Metron's issue id, or the line's position. */
  id: string
  series: string
  number?: string
  cover?: string
  date?: string
}

export interface ReadingOrder {
  id: string
  name: string
  /** Metron arc id, when it came from there. */
  metronArcId?: number
  entries: ReadingOrderEntry[]
  /** Entry ids read. */
  read: string[]
}

/** A Metron arc's issues as entries, in the order Metron lists them. */
export function entriesFromArc(issues: MetronIssueHit[]): ReadingOrderEntry[] {
  return issues.map((i) => ({
    id: `m${i.id}`,
    series: [i.series?.name, i.series?.year_began ? `(${i.series.year_began})` : ''].filter(Boolean).join(' ') || i.issue || '?',
    number: i.number,
    cover: i.image ?? undefined,
    date: i.cover_date,
  }))
}

/** One entry per line: "Civil War #1", "Amazing Spider-Man 532" or just a title. */
export function entriesFromText(text: string): ReadingOrderEntry[] {
  return text.split(/\r?\n/).map((l) => l.trim().replace(/^\d+[.)]\s+/, '')).filter(Boolean).map((line, i) => {
    const m = line.match(/^(.*?)\s*(?:#|\bvol\.?\s*|\s)(\d+(?:\.\d+)?[a-z]?)$/i)
    return m && m[1].trim() ? { id: `l${i}`, series: m[1].trim(), number: m[2] } : { id: `l${i}`, series: line }
  })
}

export const entryLabel = (e: ReadingOrderEntry) => (e.number ? `${e.series} #${e.number}` : e.series)

const norm = (s: string) => s.toLowerCase().replace(/\(\d{4}\)/g, '').replace(/[^\p{L}\p{N}]+/gu, '')

/** The library comic an entry's series is, matched by title. */
export function libraryMatch(entry: ReadingOrderEntry, items: AnyItem[]): AnyItem | undefined {
  const key = norm(entry.series)
  return key ? items.find((i) => i.categoryId === 'comics_west' && norm(i.title) === key) : undefined
}

/** The first entry not read yet. */
export const nextEntry = (o: ReadingOrder) => o.entries.find((e) => !o.read.includes(e.id))
