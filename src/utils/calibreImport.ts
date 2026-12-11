// Calibre library rows (read in Rust from metadata.db) → Books items.

import type { AnyItem, BookFormat } from '../types'
import { plainText } from './googleBooks'

export interface CalibreBook {
  id: number
  title: string
  authors: string[]
  year?: string | null
  publisher?: string | null
  series?: string | null
  seriesIndex?: number | null
  tags: string[]
  rating?: number | null
  description?: string | null
  isbn?: string | null
  formats: string[]
  language?: string | null
  pages?: string | null
  read?: boolean | null
  cover?: string | null
  added?: string | null
}

const AUDIO = ['MP3', 'M4B', 'M4A', 'AAC', 'OGG', 'FLAC', 'OPUS']

/** Calibre holds files, so a book is an ebook unless it only has audio. */
export function formatOf(formats: string[]): BookFormat | undefined {
  if (!formats.length) return undefined
  return formats.every((f) => AUDIO.includes(f.toUpperCase())) ? 'audiobook' : 'ebook'
}

/** 1.0 → "1", 2.5 → "2.5". */
export function indexText(n?: number | null): string | undefined {
  return n == null ? undefined : String(Number.isInteger(n) ? n : Math.round(n * 100) / 100)
}

export function calibreItem(b: CalibreBook): Partial<AnyItem> {
  return {
    title: b.title,
    authors: b.authors.length ? b.authors : undefined,
    releaseYear: b.year ?? undefined,
    publisher: b.publisher ?? undefined,
    saga: b.series ?? undefined,
    sagaIndex: b.series ? indexText(b.seriesIndex) : undefined,
    tags: b.tags.length ? b.tags : undefined,
    rating: b.rating ?? undefined,
    description: plainText(b.description ?? undefined),
    isbn: b.isbn ?? undefined,
    bookFormat: formatOf(b.formats),
    totalPages: b.pages ?? undefined,
    ...(b.read ? { bookStatus: 'completed' as const, consumed: true } : { bookStatus: 'plan_to_read' as const }),
  }
}
