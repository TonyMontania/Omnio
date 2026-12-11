// Hardcover (hardcover.app), a modern Goodreads alternative: book
// details for the Books library and your own library to import, through
// its GraphQL API with a personal read-only token.

import type { AnyItem, BookStatus } from '../types'
import { bookFormatOf } from './goodreads'

/** Opens Hardcover's new-token form with read-only scopes already ticked. */
export const HARDCOVER_TOKEN_URL = 'https://hardcover.app/account/api/keys/new?scope=read:catalog+read:library+read:me'

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {})
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

export async function hcQuery(token: string, query: string, variables?: Json): Promise<Json> {
  return obj(await window.ipcRenderer.invoke('hardcover:query', token, query, variables ?? {}))
}

export interface HcHit {
  id: number
  title: string
  authors: string[]
  year?: number
  pages?: number
  cover?: string
  series?: string
}

/** Search results (Typesense documents) in a light shape. */
export function readHits(results: unknown): HcHit[] {
  return list(obj(results).hits).flatMap((h): HcHit[] => {
    const d = obj(obj(h).document)
    const id = Number(d.id)
    const title = str(d.title)
    if (!id || !title) return []
    const featured = obj(d.featured_series)
    const series = str(obj(featured.series).name) ?? str(list(d.series_names)[0])
    const position = num(featured.position)
    return [{
      id, title,
      authors: list(d.author_names).map(String).slice(0, 3),
      year: num(d.release_year),
      pages: num(d.pages),
      cover: str(obj(d.image).url),
      series: series ? (position ? `${series} #${position}` : series) : undefined,
    }]
  })
}

export async function searchBooks(token: string, query: string): Promise<HcHit[]> {
  const data = await hcQuery(token, 'query Search($q: String!) { search(query: $q, query_type: "Book", per_page: 20) { results } }', { q: query })
  return readHits(obj(data.search).results)
}

const BOOK_FIELDS = 'id title subtitle description pages release_year release_date cached_image cached_contributors cached_featured_series cached_tags'

export async function getBook(token: string, id: number): Promise<Json | undefined> {
  const data = await hcQuery(token, `query Book($id: Int!) { books(where: {id: {_eq: $id}}, limit: 1) { ${BOOK_FIELDS} default_physical_edition { isbn_13 isbn_10 pages edition_format publisher { name } } } }`, { id })
  return list(data.books)[0] as Json | undefined
}

/** Authors and translators from the cached contributor list. */
export function contributors(book: Json): { authors: string[]; translator?: string } {
  const authors: string[] = []
  const translators: string[] = []
  for (const c of list(book.cached_contributors)) {
    const name = str(obj(obj(c).author).name)
    if (!name) continue
    const role = str(obj(c).contribution)?.toLowerCase()
    if (!role || role === 'author') authors.push(name)
    else if (role === 'translator') translators.push(name)
  }
  return { authors: [...new Set(authors)], translator: translators.join(', ') || undefined }
}

export function coverOf(book: Json): string | undefined {
  return str(obj(book.cached_image).url)
}

/** Fields a book brings to the Books library. */
export function bookPatch(book: Json, edition?: Json): Partial<AnyItem> {
  const { authors, translator } = contributors(book)
  const featured = obj(book.cached_featured_series)
  const position = num(featured.position)
  const genres = list(obj(book.cached_tags).Genre).map((g) => str(obj(g).tag)).filter((g): g is string => !!g).slice(0, 5)
  const ed = edition ?? obj(book.default_physical_edition)
  const pages = num(ed.pages) ?? num(book.pages)
  const year = num(book.release_year)
  return {
    title: str(book.title),
    authors: authors.length ? authors : undefined,
    translator,
    description: str(book.description),
    releaseYear: year ? String(year) : undefined,
    totalPages: pages ? String(pages) : undefined,
    isbn: str(ed.isbn_13) ?? str(ed.isbn_10),
    publisher: str(obj(ed.publisher).name),
    bookFormat: str(ed.edition_format) ? bookFormatOf(str(ed.edition_format)) : undefined,
    saga: str(obj(featured.series).name),
    sagaIndex: position != null ? String(position) : undefined,
    genres: genres.length ? genres : undefined,
  }
}

const STATUS: Record<number, BookStatus> = { 1: 'plan_to_read', 2: 'reading', 3: 'completed', 4: 'paused', 5: 'dropped' }

export interface HcLibraryBook {
  key: string
  status: BookStatus
  patch: Partial<AnyItem>
  cover?: string
  rating?: number
  addedAt?: string
  startedAt?: string
  finishedAt?: string
  review?: string
  notes?: string
}

/** One entry of your library; "Ignored" books are left out. */
export function readUserBook(raw: unknown): HcLibraryBook | null {
  const ub = obj(raw)
  const status = STATUS[Number(ub.status_id)]
  const book = obj(ub.book)
  const patch = bookPatch(book, Object.keys(obj(ub.edition)).length ? obj(ub.edition) : undefined)
  if (!status || !patch.title) return null
  const rating = num(typeof ub.rating === 'string' ? Number(ub.rating) : ub.rating)
  return {
    key: String(book.id ?? patch.title),
    status,
    patch,
    cover: coverOf(book),
    rating: rating && rating > 0 ? rating : undefined,
    addedAt: str(ub.date_added),
    startedAt: str(ub.first_started_reading_date),
    finishedAt: str(ub.last_read_date),
    review: str(ub.review_raw),
    notes: str(ub.private_notes),
  }
}

const PAGE = 200

/** Every book in your library, a page at a time. */
export async function myLibrary(token: string): Promise<HcLibraryBook[]> {
  const me = list((await hcQuery(token, 'query Me { me { id } }')).me)[0]
  const userId = num(obj(me).id)
  if (!userId) throw new Error('Hardcover did not say which account this token belongs to.')
  const out: HcLibraryBook[] = []
  for (let offset = 0; offset < 10000; offset += PAGE) {
    const data = await hcQuery(token, `query Library($user: Int!, $offset: Int!) {
      user_books(where: {user_id: {_eq: $user}}, order_by: {date_added: desc}, limit: ${PAGE}, offset: $offset) {
        status_id rating date_added first_started_reading_date last_read_date review_raw private_notes
        book { ${BOOK_FIELDS} }
        edition { isbn_13 isbn_10 pages edition_format publisher { name } }
      }
    }`, { user: userId, offset })
    const page = list(data.user_books)
    for (const ub of page) {
      const b = readUserBook(ub)
      if (b) out.push(b)
    }
    if (page.length < PAGE) break
  }
  return out
}
