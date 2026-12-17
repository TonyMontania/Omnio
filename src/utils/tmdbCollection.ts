import type { AnyItem } from '../types'

export interface CollectionPart { id: number; title: string; originalTitle?: string | null; releaseDate?: string | null; posterPath?: string | null; overview?: string | null }
export interface TmdbCollection { id: number; name: string; parts: CollectionPart[] }

export const partYear = (p: CollectionPart) => p.releaseDate?.slice(0, 4) || undefined
export const posterUrl = (path?: string | null, size = 'w342') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : undefined)

const norm = (s?: string) => (s ?? '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')

export function ownedPart(part: CollectionPart, movies: AnyItem[]): AnyItem | undefined {
  const titles = [part.title, part.originalTitle].filter((x): x is string => !!x).map(norm)
  const year = partYear(part)
  return movies.find((m) => {
    if (![m.title, ...(m.alternativeTitles ?? [])].some((a) => titles.includes(norm(a)))) return false
    const mine = m.releaseYear ?? m.releaseDate?.slice(0, 4)
    return !year || !mine || mine === year
  })
}

export function orderedParts(c: TmdbCollection): CollectionPart[] {
  return [...c.parts].sort((a, b) => (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999'))
}
