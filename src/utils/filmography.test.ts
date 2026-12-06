import { describe, it, expect } from 'vitest'
import { peopleOf, isWatched, filmographyEntries, filmographyCount, libraryFilms } from './filmography'
import type { AnyItem } from '../types'

const movie = (o: Partial<AnyItem>): AnyItem => ({ id: o.title ?? 'x', categoryId: 'peliculas', title: 'x', createdAt: 0, tags: [], ...o } as AnyItem)

describe('filmography', () => {
  it('lists directors first, then cast without repeats', () => {
    const m = movie({ directors: ['Clint Eastwood'], cast: ['Clint Eastwood', 'Gene Hackman', 'Morgan Freeman'] })
    expect(peopleOf(m, 2)).toEqual([
      { name: 'Clint Eastwood', role: 'director' },
      { name: 'Gene Hackman', role: 'actor' },
    ])
  })

  it('counts a movie as watched from any of its signals', () => {
    expect(isWatched(movie({ consumed: true }))).toBe(true)
    expect(isWatched(movie({ viewings: [{ id: 'v', date: '2024-01-01' }] } as Partial<AnyItem>))).toBe(true)
    expect(isWatched(movie({ timesWatched: '2' }))).toBe(true)
    expect(isWatched(movie({}))).toBe(false)
  })

  it('matches credits to the library and leaves unreleased ones out of the count', () => {
    const lib = [
      movie({ title: 'Dr. Strangelove', releaseYear: '1964', consumed: true }),
      movie({ title: 'La naranja mecánica', releaseYear: '1971' }),
    ]
    const entries = filmographyEntries([
      { id: 3, title: 'Untitled', releaseDate: null },
      { id: 2, title: 'A Clockwork Orange', originalTitle: 'La naranja mecánica', releaseDate: '1971-12-19' },
      { id: 1, title: 'Dr. Strangelove', releaseDate: '1964-01-29' },
      { id: 4, title: 'The Shining', releaseDate: '1980-05-23' },
    ], lib, '2026-01-01')
    expect(entries.map((e) => e.part.id)).toEqual([1, 2, 4, 3])
    expect(entries.map((e) => !!e.mine)).toEqual([true, true, false, false])
    expect(filmographyCount(entries)).toEqual({ watched: 1, total: 3 })
  })

  it('finds library movies by credit when there is no TMDb', () => {
    const lib = [
      movie({ title: 'B', releaseYear: '1999', cast: ['Keanu Reeves'] }),
      movie({ title: 'A', releaseYear: '1994', cast: ['keanu reeves'] }),
      movie({ title: 'C', directors: ['Keanu Reeves'] }),
    ]
    expect(libraryFilms({ name: 'Keanu Reeves', role: 'actor' }, lib).map((m) => m.title)).toEqual(['A', 'B'])
  })
})
