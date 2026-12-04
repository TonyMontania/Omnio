// Goodreads' library export (My Books → Import and export → Export
// library): one CSV row a book with its exclusive shelf (read, currently
// reading, to read, or one of your own), your other shelves, rating,
// dates, review, private notes, read count and edition details. Titles
// carry their series in brackets ("The Way of Kings (The Stormlight
// Archive, #1)"), which becomes the book's saga and number.

import type { BookFormat, BookStatus } from '../types'
import { colIndex, parseCsv } from './csv'

export interface GoodreadsBook {
  title: string
  authors: string[]
  status: BookStatus
  rating?: number
  finishedAt?: string
  addedAt?: string
  isbn?: string
  publisher?: string
  format?: BookFormat
  pages?: string
  year?: string
  saga?: string
  sagaIndex?: string
  shelves: string[]
  review?: string
  notes?: string
  readCount?: number
}

export const isGoodreadsCsv = (text: string) => /exclusive shelf/i.test(text.slice(0, 600)) && /book id/i.test(text.slice(0, 600))

const SHELF_STATUS: Record<string, BookStatus> = {
  'read': 'completed',
  'currently-reading': 'reading',
  'to-read': 'plan_to_read',
  // Common shelves people make for these.
  'did-not-finish': 'dropped',
  'dnf': 'dropped',
  'abandoned': 'dropped',
  'on-hold': 'paused',
  'paused': 'paused',
}

/** "Kindle Edition", "Mass Market Paperback", "Audible Audio"… */
export function bookFormatOf(binding?: string): BookFormat | undefined {
  const b = (binding ?? '').toLowerCase()
  if (!b) return undefined
  if (/audio/.test(b)) return 'audiobook'
  if (/kindle|ebook|e-book|nook|digital/.test(b)) return 'ebook'
  if (/hardcover|hardback/.test(b)) return 'hardcover'
  if (/paperback|softcover/.test(b)) return 'paperback'
  return 'other'
}

/** "Title (Series, #2)" → title, series and number. */
export function splitSeries(title: string): { title: string; saga?: string; sagaIndex?: string } {
  const m = /^(.*\S)\s+\(([^()]+?),?\s+#([\d.]+)(?:-[\d.]+)?\)$/.exec(title.trim())
  return m ? { title: m[1], saga: m[2].trim(), sagaIndex: m[3] } : { title: title.trim() }
}

const date = (raw?: string) => {
  const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(raw?.trim() ?? '')
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : undefined
}
// ISBNs come wrapped as ="0765326353" so spreadsheets keep the zeros.
const isbnOf = (raw?: string) => raw?.replace(/^="?|"$/g, '').replace(/"/g, '').trim() || undefined
// Reviews keep Goodreads' line breaks as <br/>.
const textOf = (raw?: string) => raw?.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim() || undefined

export function readGoodreads(text: string): GoodreadsBook[] {
  const table = parseCsv(text)
  const [head, ...rows] = table
  if (!head) return []
  const col = (name: string) => colIndex(head, name)
  const at = (row: string[], name: string) => { const i = col(name); return i >= 0 ? row[i]?.trim() || undefined : undefined }
  const out: GoodreadsBook[] = []
  for (const row of rows) {
    const raw = at(row, 'Title')
    if (!raw) continue
    const { title, saga, sagaIndex } = splitSeries(raw)
    const authors = [at(row, 'Author'), ...(at(row, 'Additional Authors')?.split(/,\s*/) ?? [])].filter((a): a is string => !!a)
    const exclusive = at(row, 'Exclusive Shelf')?.toLowerCase() ?? 'to-read'
    const shelves = (at(row, 'Bookshelves')?.split(/,\s*/) ?? []).map((s) => s.trim()).filter(Boolean)
    // Your own exclusive shelf tells the status when its name does; it stays a tag either way.
    // A book on "read" that is also on a shelf like "dnf" was dropped, not finished.
    const fromShelves = shelves.map((s) => SHELF_STATUS[s.toLowerCase()]).find(Boolean)
    const status = (exclusive === 'read' && (fromShelves === 'dropped' || fromShelves === 'paused') ? fromShelves : SHELF_STATUS[exclusive]) ?? fromShelves ?? 'plan_to_read'
    const rating = Number(at(row, 'My Rating'))
    const count = Number(at(row, 'Read Count'))
    const pages = at(row, 'Number of Pages')
    out.push({
      title,
      authors: [...new Set(authors)],
      status,
      rating: rating > 0 ? rating : undefined,
      finishedAt: date(at(row, 'Date Read')),
      addedAt: date(at(row, 'Date Added')),
      isbn: isbnOf(at(row, 'ISBN13')) ?? isbnOf(at(row, 'ISBN')),
      publisher: at(row, 'Publisher'),
      format: bookFormatOf(at(row, 'Binding')),
      pages: pages && pages !== '0' ? pages : undefined,
      year: at(row, 'Original Publication Year') ?? at(row, 'Year Published'),
      saga,
      sagaIndex,
      shelves: shelves.filter((s) => !['read', 'currently-reading', 'to-read'].includes(s.toLowerCase())),
      review: textOf(at(row, 'My Review')),
      notes: textOf(at(row, 'Private Notes')),
      readCount: count > 0 ? count : undefined,
    })
  }
  return out
}
