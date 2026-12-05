// Open Library results shaped into Omnio fields, shared by its fetcher and by
// the automatic fill-in for Quick add (utils/autoFill).

import type { Item, PublicationStatus, BookFormat } from '../types'

export interface OlHit {
  key: string                       // "/works/OL45804W"
  title: string
  author_name?: string[]
  first_publish_year?: number
  publisher?: string[]
  isbn?: string[]
  number_of_pages_median?: number
  cover_i?: number
  subject?: string[]
  language?: string[]
}

export interface OlWork {
  description?: string | { value?: string }
  subjects?: string[]
  covers?: number[]
  // OL doesn't publish a canonical "publication status" per work — leave it
  // to the user to set after applying.
}

export const COVER_URL = (id?: number) => (id ? `https://covers.openlibrary.org/b/id/${id}-L.jpg` : null)

// OpenLibrary "subjects" are a huge messy list — cap to a reasonable few
// so the tag pool doesn't explode after a single fetch.
export function pickSubjects(hit: OlHit, work: OlWork | null): string[] {
  const raw = [...(hit.subject ?? []), ...(work?.subjects ?? [])]
  // Drop obvious noise (year ranges, generic library headings).
  return Array.from(new Set(raw.filter((s) => s.length < 40 && !/^\d+$/.test(s)))).slice(0, 8)
}

export function stripDesc(v?: string | { value?: string }): string | undefined {
  if (!v) return undefined
  return typeof v === 'string' ? v : v.value
}

// Best-guess format from OL's format hints when the ISBN list contains
// something obvious. Users override in the editor anyway.
export function guessFormat(): BookFormat | undefined {
  return undefined  // no reliable signal; leave for user.
}

export async function hitToPatch(hit: OlHit): Promise<Partial<Item>> {
  const wr = await window.ipcRenderer.invoke('openlibrary:work', hit.key) as { ok: boolean; data?: OlWork; error?: string }
  const work = wr?.ok ? (wr.data ?? null) : null
  const patch: Partial<Item> = {
    title: hit.title,
    authors: hit.author_name && hit.author_name.length > 0 ? hit.author_name : undefined,
    description: stripDesc(work?.description),
    genres: pickSubjects(hit, work),
    publisher: hit.publisher?.[0],
    totalPages: hit.number_of_pages_median ? String(hit.number_of_pages_median) : undefined,
    isbn: hit.isbn?.[0],
    releaseDate: hit.first_publish_year ? `${hit.first_publish_year}-01-01` : undefined,
    bookFormat: guessFormat(),
    // OpenLibrary's model is book-per-edition; if the user is tracking a
    // specific edition, they'll adjust after fetching.
    pubStatus: undefined as PublicationStatus | undefined,
  }
  return patch
}
