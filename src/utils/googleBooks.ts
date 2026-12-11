// Google Books volumes → Books fields. Covers come from the largest
// image Google has for the volume, without the page-curl effect.

import type { AnyItem } from '../types'

export interface GbVolume {
  id: string
  volumeInfo?: {
    title?: string
    subtitle?: string
    authors?: string[]
    publisher?: string
    publishedDate?: string
    description?: string
    industryIdentifiers?: { type?: string; identifier?: string }[]
    pageCount?: number
    categories?: string[]
    language?: string
    imageLinks?: Record<string, string | undefined>
  }
}

const SIZES = ['extraLarge', 'large', 'medium', 'small', 'thumbnail', 'smallThumbnail']

export function coverOf(v: GbVolume): string | undefined {
  const links = v.volumeInfo?.imageLinks ?? {}
  const url = SIZES.map((s) => links[s]).find(Boolean)
  return url?.replace(/^http:/, 'https:').replace(/&edge=curl/, '')
}

export function thumbOf(v: GbVolume): string | undefined {
  const l = v.volumeInfo?.imageLinks
  return (l?.thumbnail ?? l?.smallThumbnail)?.replace(/^http:/, 'https:')
}

/** Google descriptions come as HTML. */
export function plainText(html?: string): string | undefined {
  const s = html?.replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim()
  return s || undefined
}

export function volumePatch(v: GbVolume): Partial<AnyItem> {
  const i = v.volumeInfo ?? {}
  const ids = i.industryIdentifiers ?? []
  const isbn = ids.find((x) => x.type === 'ISBN_13')?.identifier ?? ids.find((x) => x.type === 'ISBN_10')?.identifier
  // "Fiction / Fantasy / Epic" → "Fantasy", "Epic".
  const genres = [...new Set((i.categories ?? []).flatMap((c) => c.split('/').map((p) => p.trim())).filter((g) => g && !/^(general|fiction|ficción|nonfiction)$/i.test(g)))].slice(0, 5)
  const date = i.publishedDate ?? ''
  return {
    title: [i.title, i.subtitle].filter(Boolean).join(': ') || undefined,
    authors: i.authors?.length ? i.authors : undefined,
    publisher: i.publisher,
    description: plainText(i.description),
    releaseYear: /^\d{4}/.test(date) ? date.slice(0, 4) : undefined,
    releaseDate: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
    totalPages: i.pageCount ? String(i.pageCount) : undefined,
    isbn,
    genres: genres.length ? genres : undefined,
  }
}
