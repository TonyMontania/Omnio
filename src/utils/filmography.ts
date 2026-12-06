// A director's or actor's movies next to the library: which ones you
// have and which you've watched ("7 of 12 Kubrick films watched").

import type { AnyItem } from '../types'
import { ownedPart, type CollectionPart } from './tmdbCollection'

export type PersonRole = 'director' | 'actor'
export interface Person { name: string; role: PersonRole }
export interface PersonMovies { id: number; name: string; profilePath?: string | null; parts: CollectionPart[] }

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** The movie's directors, then its first-billed cast. */
export function peopleOf(movie: AnyItem, castLimit = 6): Person[] {
  const out: Person[] = []
  for (const name of movie.directors ?? []) if (name.trim()) out.push({ name: name.trim(), role: 'director' })
  for (const name of (movie.cast ?? []).slice(0, castLimit)) {
    if (name.trim() && !out.some((p) => same(p.name, name))) out.push({ name: name.trim(), role: 'actor' })
  }
  return out
}

/** Seen at least once: marked watched, a logged viewing, or a watch count. */
export function isWatched(movie: AnyItem): boolean {
  return !!movie.consumed || (movie.viewings?.length ?? 0) > 0 || Number(movie.timesWatched) > 0
}

export interface FilmographyEntry { part: CollectionPart; mine?: AnyItem; watched: boolean; released: boolean }

/** Every credit, oldest first and unreleased last, matched against the library. */
export function filmographyEntries(parts: CollectionPart[], movies: AnyItem[], today = new Date().toISOString().slice(0, 10)): FilmographyEntry[] {
  return [...parts]
    .sort((a, b) => (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999'))
    .map((part) => {
      const mine = ownedPart(part, movies)
      const released = !!part.releaseDate && part.releaseDate <= today
      return { part, mine, watched: !!mine && isWatched(mine), released }
    })
}

/** Released movies counted, watched ones among them. */
export function filmographyCount(entries: FilmographyEntry[]): { watched: number; total: number } {
  const released = entries.filter((e) => e.released || e.mine)
  return { watched: released.filter((e) => e.watched).length, total: released.length }
}

/** Without TMDb: the library movies that credit this person. */
export function libraryFilms(person: Person, movies: AnyItem[]): AnyItem[] {
  const list = (m: AnyItem) => (person.role === 'director' ? m.directors : m.cast) ?? []
  return movies
    .filter((m) => list(m).some((n) => same(n, person.name)))
    .sort((a, b) => (a.releaseYear ?? a.releaseDate ?? '9999').localeCompare(b.releaseYear ?? b.releaseDate ?? '9999'))
}
