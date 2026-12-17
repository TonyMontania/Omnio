import type { Item, PublicationStatus, BookFormat } from '../types'

export interface OlHit {
  key: string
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
}

export const COVER_URL = (id?: number) => (id ? `https://covers.openlibrary.org/b/id/${id}-L.jpg` : null)

export function pickSubjects(hit: OlHit, work: OlWork | null): string[] {
  const raw = [...(hit.subject ?? []), ...(work?.subjects ?? [])]
  return Array.from(new Set(raw.filter((s) => s.length < 40 && !/^\d+$/.test(s)))).slice(0, 8)
}

export function stripDesc(v?: string | { value?: string }): string | undefined {
  if (!v) return undefined
  return typeof v === 'string' ? v : v.value
}

export function guessFormat(): BookFormat | undefined {
  return undefined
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
    pubStatus: undefined as PublicationStatus | undefined,
  }
  return patch
}
