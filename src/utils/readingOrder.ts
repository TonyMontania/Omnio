import type { AnyItem } from '../types'
import type { MetronIssueHit } from './metron'

export interface ReadingOrderEntry {
  id: string
  series: string
  number?: string
  cover?: string
  date?: string
}

export interface ReadingOrder {
  id: string
  name: string
  metronArcId?: number
  entries: ReadingOrderEntry[]
  read: string[]
}

export function entriesFromArc(issues: MetronIssueHit[]): ReadingOrderEntry[] {
  return issues.map((i) => ({
    id: `m${i.id}`,
    series: [i.series?.name, i.series?.year_began ? `(${i.series.year_began})` : ''].filter(Boolean).join(' ') || i.issue || '?',
    number: i.number,
    cover: i.image ?? undefined,
    date: i.cover_date,
  }))
}

export function entriesFromText(text: string): ReadingOrderEntry[] {
  return text.split(/\r?\n/).map((l) => l.trim().replace(/^\d+[.)]\s+/, '')).filter(Boolean).map((line, i) => {
    const m = line.match(/^(.*?)\s*(?:#|\bvol\.?\s*|\s)(\d+(?:\.\d+)?[a-z]?)$/i)
    return m && m[1].trim() ? { id: `l${i}`, series: m[1].trim(), number: m[2] } : { id: `l${i}`, series: line }
  })
}

export const entryLabel = (e: ReadingOrderEntry) => (e.number ? `${e.series} #${e.number}` : e.series)

const norm = (s: string) => s.toLowerCase().replace(/\(\d{4}\)/g, '').replace(/[^\p{L}\p{N}]+/gu, '')

export function libraryMatch(entry: ReadingOrderEntry, items: AnyItem[]): AnyItem | undefined {
  const key = norm(entry.series)
  return key ? items.find((i) => i.categoryId === 'comics_west' && norm(i.title) === key) : undefined
}

export const nextEntry = (o: ReadingOrder) => o.entries.find((e) => !o.read.includes(e.id))
