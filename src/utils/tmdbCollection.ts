// A TMDb collection and which of its movies are already in the library.

import type { AnyItem } from '../types'

export interface CollectionPart { id: number; title: string; releaseDate?: string | null; posterPath?: string | null; overview?: string | null }
export interface TmdbCollection { id: number; name: string; parts: CollectionPart[] }

export const partYear = (p: CollectionPart) => p.releaseDate?.slice(0, 4) || undefined
export const posterUrl = (path?: string | null, size = 'w342') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : undefined)

const norm = (s?: string) => (s ?? '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')

/** The movie in the library that is this part, by title (and year when both know it). */
export function ownedPart(part: CollectionPart, movies: AnyItem[]): AnyItem | undefined {
  const title = norm(part.title)
  const year = partYear(part)
  return movies.find((m) => {
    if (norm(m.title) !== title && !(m.alternativeTitles ?? []).some((a) => norm(a) === title)) return false
    const mine = m.releaseYear ?? m.releaseDate?.slice(0, 4)
    return !year || !mine || mine === year
  })
}

/** Released first, unreleased (no date yet) last. */
export function orderedParts(c: TmdbCollection): CollectionPart[] {
  return [...c.parts].sort((a, b) => (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999'))
}
