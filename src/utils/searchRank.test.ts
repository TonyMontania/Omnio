import { describe, expect, it } from 'vitest'
import { isExactMatch, normalizeTitle, parseRankQuery, rankHits } from './searchRank'

type Hit = { title: string; alt?: string[]; year?: number }
const rank = (hits: Hit[], q: string) => rankHits(hits, q, (h) => ({ titles: [h.title, ...(h.alt ?? [])], year: h.year })).map((h) => h.title)

describe('searchRank', () => {
  it('normalizes accents, case and punctuation', () => {
    expect(normalizeTitle('Pokémon: Rojo & Azul!')).toBe('pokemon rojo and azul')
    expect(normalizeTitle('進撃の巨人')).toBe('進撃の巨人')
  })

  it('reads a year written after the title', () => {
    expect(parseRankQuery('Berserk (1997)')).toMatchObject({ text: 'Berserk', year: 1997, yearExplicit: true })
    expect(parseRankQuery('Hellblade 2024')).toMatchObject({ text: 'Hellblade', full: 'Hellblade 2024', year: 2024, yearExplicit: false })
    expect(parseRankQuery('1984').text).toBe('1984'); expect(parseRankQuery('1984').year).toBeUndefined()
  })

  it('puts the exact title first even when the source ranked it lower', () => {
    expect(rank([
      { title: 'Berserk of Gluttony' },
      { title: 'Berserk: The Golden Age Arc' },
      { title: 'Berserk' },
    ], 'berserk')[0]).toBe('Berserk')
  })

  it('matches alternative titles', () => {
    expect(rank([
      { title: 'Shingeki no Kyojin: Lost Girls' },
      { title: 'Shingeki no Kyojin', alt: ['Attack on Titan'] },
    ], 'attack on titan')[0]).toBe('Shingeki no Kyojin')
  })

  it('uses the year to pick between remakes', () => {
    const hits = [{ title: 'Berserk', year: 2016 }, { title: 'Berserk', year: 1997 }]
    expect(rank(hits, 'Berserk (1997)')[0]).toBe('Berserk')
    expect(rankHits(hits, 'Berserk (1997)', (h) => ({ titles: [h.title], year: h.year }))[0].year).toBe(1997)
  })

  it('keeps titles that end in a number whole', () => {
    expect(rank([
      { title: 'Blade Runner' },
      { title: 'Blade Runner 2049' },
    ], 'Blade Runner 2049')[0]).toBe('Blade Runner 2049')
  })

  it('keeps the source order between equal matches', () => {
    expect(rank([{ title: 'Doom' }, { title: 'DOOM' }], 'doom')).toEqual(['Doom', 'DOOM'])
  })

  it('tells an exact match', () => {
    expect(isExactMatch('hollow knight', ['Hollow Knight'])).toBe(true)
    expect(isExactMatch('hollow knight', ['Hollow Knight: Silksong'])).toBe(false)
  })
})
