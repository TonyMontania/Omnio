import { describe, expect, it } from 'vitest'
import { creditLine, normalizeRole, parseRefs, vgmdbTrackCredits, type CreditTrack } from './vgmdbTrackCredits'

const TRACKS: CreditTrack[] = [
  { disc: 1, number: 1, title: 'Opening' },
  { disc: 1, number: 2, title: 'City of Tears' },
  { disc: 1, number: 3, title: 'Town' },
  { disc: 1, number: 4, title: 'Battle' },
  { disc: 1, number: 5, title: 'Ending Song' },
  { disc: 2, number: 1, title: 'Bonus' },
  { disc: 2, number: 2, title: 'Bonus Remix' },
]

const lineFor = (notes: string, credits: { role: string; names: string }[] = []) => {
  const map = vgmdbTrackCredits(notes, credits, TRACKS)
  return Object.fromEntries([...map].map(([k, v]) => [k, creditLine(v)]))
}

describe('per-track credits in VGMdb notes', () => {
  it('reads numbered lines with one or several roles', () => {
    expect(lineFor('M01-03: Composer: Ana Ruiz / Arranger: Ken Mori\nM04 Composed by Lia Chen, Arranged by Ken Mori')).toEqual({
      '1:1': 'Composer: Ana Ruiz · Arranger: Ken Mori',
      '1:2': 'Composer: Ana Ruiz · Arranger: Ken Mori',
      '1:3': 'Composer: Ana Ruiz · Arranger: Ken Mori',
      '1:4': 'Composer: Lia Chen · Arranger: Ken Mori',
    })
  })

  it('keeps several names under one role', () => {
    expect(lineFor('Track 5: Lyrics: Mia Sato, Vocals: Yui, Rin')).toEqual({ '1:5': 'Lyrics: Mia Sato · Vocals: Yui, Rin' })
  })

  it('follows disc headings', () => {
    expect(lineFor('Disc 2\n01~02 Arranged by DJ Kei')).toEqual({ '2:1': 'Arranger: DJ Kei', '2:2': 'Arranger: DJ Kei' })
  })

  it('matches roles scoped to a track title or to numbers', () => {
    expect(lineFor('Soprano (City of Tears): Amelia Jones\nComposer (M3, M5): Lia Chen')).toEqual({
      '1:2': 'Soprano: Amelia Jones',
      '1:3': 'Composer: Lia Chen',
      '1:5': 'Composer: Lia Chen',
    })
  })

  it('reads names tagged with tracks, in the notes and in the Credits table', () => {
    expect(lineFor('Composer: Ana Ruiz (M1, M3), Lia Chen (M2)', [{ role: 'Vocals', names: 'Yui (M5)' }])).toEqual({
      '1:1': 'Composer: Ana Ruiz',
      '1:2': 'Composer: Lia Chen',
      '1:3': 'Composer: Ana Ruiz',
      '1:5': 'Vocals: Yui',
    })
  })

  it('ignores album-wide lines, prose and tracks that do not exist', () => {
    expect(lineFor('Music by Christopher Larkin\nViola: Timothy Cheel\nLimited to 4000 copies.\n"The score captures the world."\nM09: Composer: Nobody')).toEqual({})
  })
})

describe('credit helpers', () => {
  it('names the usual roles the same way', () => {
    expect(normalizeRole('Composed by')).toBe('Composer')
    expect(normalizeRole('Composition & Arrangement')).toBe('Composer & Arranger')
    expect(normalizeRole('viola')).toBe('Viola')
  })

  it('expands track ranges', () => {
    expect(parseRefs('M1-3, M5')).toEqual([1, 2, 3, 5])
    expect(parseRefs('01~02')).toEqual([1, 2])
  })
})
