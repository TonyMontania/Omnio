// CSV files other trackers can import: Letterboxd (watched movies, with
// rating, date, tags and review) and Goodreads (books, with shelf,
// rating, dates and review). Columns and formats follow each site's
// import page.

import type { Item } from '../types'
import { buildCsv } from './csv'

const day = (iso?: string) => (/^\d{4}-\d{2}-\d{2}/.test(iso ?? '') ? iso!.slice(0, 10) : '')
const half = (r?: number) => (r && r > 0 ? String(Math.min(5, Math.round(r * 2) / 2)) : '')

/** Watched or rated movies; Letterboxd logs every row it imports as watched. */
export function letterboxdCsv(items: Item[]): { csv: string; count: number } {
  const rows = items
    .filter((m) => m.categoryId === 'peliculas' && (m.consumed || m.finishedAt || (m.rating ?? 0) > 0))
    .map((m) => ({
      Title: m.title,
      Year: m.releaseYear ?? m.releaseDate?.slice(0, 4) ?? '',
      imdbID: m.imdbId ?? '',
      Rating: half(m.rating),
      WatchedDate: day(m.finishedAt),
      Rewatch: Number(m.timesWatched ?? 0) > 1 ? 'true' : 'false',
      Tags: (m.tags ?? []).join(', '),
      Review: m.movieReview ?? '',
    }))
  return { csv: buildCsv(rows), count: rows.length }
}

const SHELF: Record<string, string> = { completed: 'read', reading: 'currently-reading', plan_to_read: 'to-read', paused: 'currently-reading', dropped: 'read' }
const BINDING: Record<string, string> = { hardcover: 'Hardcover', paperback: 'Paperback', ebook: 'Kindle Edition', audiobook: 'Audiobook' }
const slash = (iso?: string) => day(iso).replace(/-/g, '/')

/** Every book; the status becomes Goodreads' exclusive shelf, tags its other shelves. */
export function goodreadsCsv(items: Item[]): { csv: string; count: number } {
  const rows = items
    .filter((b) => b.categoryId === 'libros')
    .map((b) => {
      const isbn = (b.isbn ?? '').replace(/[^0-9Xx]/g, '')
      const shelf = SHELF[b.bookStatus ?? 'plan_to_read'] ?? 'to-read'
      const shelves = [...(b.bookStatus === 'dropped' ? ['did-not-finish'] : []), ...(b.tags ?? [])]
      return {
        Title: b.title,
        Author: b.authors?.[0] ?? '',
        'Additional Authors': (b.authors ?? []).slice(1).join(', '),
        ISBN: isbn.length === 10 ? isbn : '',
        ISBN13: isbn.length === 13 ? isbn : '',
        'My Rating': b.rating ? String(Math.round(b.rating)) : '0',
        Publisher: b.publisher ?? '',
        Binding: BINDING[b.bookFormat ?? ''] ?? '',
        'Number of Pages': b.totalPages ?? '',
        'Year Published': b.releaseYear ?? b.releaseDate?.slice(0, 4) ?? '',
        'Date Read': shelf === 'read' && b.bookStatus === 'completed' ? slash(b.finishedAt) : '',
        'Date Added': slash(new Date(b.createdAt).toISOString()),
        Bookshelves: shelves.join(', '),
        'Exclusive Shelf': shelf,
        'My Review': b.bookReview ?? '',
        'Private Notes': b.notes ?? '',
      }
    })
  return { csv: buildCsv(rows), count: rows.length }
}
