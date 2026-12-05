import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { autoFillSource, fillEmpty, lookUp, titleMatches } from './autoFill'

const stub = (fields: Partial<AnyItem>): AnyItem => ({ id: 'x', categoryId: 'anime', title: 'Frieren', cover: '', tags: [], createdAt: 0, ...fields }) as AnyItem

describe('autoFillSource', () => {
  it('uses keyless sources always and keyed ones only with a key', () => {
    expect(autoFillSource('anime', {})).toBe('AniList')
    expect(autoFillSource('manhwa', {})).toBe('AniList')
    expect(autoFillSource('libros', {})).toBe('Open Library')
    expect(autoFillSource('peliculas', {})).toBeNull()
    expect(autoFillSource('peliculas', { tmdb: 'k'.repeat(32) })).toBe('TMDb')
    expect(autoFillSource('videojuegos', { igdbId: 'id-1234567', igdbSecret: 'secret-123' })).toBe('IGDB')
    expect(autoFillSource('musica', {})).toBeNull()
  })
})

describe('titleMatches', () => {
  it('ignores case, accents and punctuation but never guesses', () => {
    expect(titleMatches('Pokemon: Red', ['Pokémon Red'])).toBe(true)
    expect(titleMatches('Frieren', ['Frieren 2'])).toBe(false)
    expect(titleMatches('', [''])).toBe(false)
  })
})

describe('fillEmpty', () => {
  it('only fills fields that are empty and leaves your title and tags alone', () => {
    const item = stub({ genres: [], animeDescription: 'Mine', tags: ['fav'] })
    const out = fillEmpty(item, { title: 'Sousou no Frieren', genres: ['Fantasy'], animeDescription: 'Theirs', totalEpisodes: '28', tags: ['x'], studios: [] })
    expect(out).toEqual({ genres: ['Fantasy'], totalEpisodes: '28', alternativeTitles: ['Sousou no Frieren'] })
  })

  it('keeps the source title as an alternative, never your own title twice', () => {
    const out = fillEmpty(stub({}), { title: 'Frieren: Beyond Journey’s End', alternativeTitles: ['Sousou no Frieren', 'Frieren'] })
    expect(out.alternativeTitles).toEqual(['Frieren: Beyond Journey’s End', 'Sousou no Frieren'])
  })
})

describe('lookUp', () => {
  it('fills from AniList only on an exact title match', async () => {
    const hit = { id: 7, title: { romaji: 'Sousou no Frieren', english: 'Frieren' }, episodes: 28, coverImage: { large: 'c.jpg' } }
    const invoke = async () => ({ ok: true, data: [{ ...hit, id: 1, title: { romaji: 'Frieren 2' } }, hit] })
    const r = await lookUp(stub({}), {}, invoke)
    expect(r.kind).toBe('found')
    if (r.kind === 'found') {
      expect(r.found.patch).toMatchObject({ anilistId: 7, totalEpisodes: '28' })
      expect(r.found.coverUrl).toBe('c.jpg')
    }
    expect((await lookUp(stub({ title: 'Something else' }), {}, invoke)).kind).toBe('none')
  })

  it('reports a source that did not answer', async () => {
    expect((await lookUp(stub({}), {}, async () => ({ ok: false, error: 'offline' }))).kind).toBe('failed')
    expect((await lookUp(stub({}), {}, async () => { throw new Error('boom') })).kind).toBe('failed')
  })
})
