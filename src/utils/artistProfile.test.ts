import { describe, expect, it } from 'vitest'
import { buildArtistProfile, joinOrigin, mapRole, membersFromRelations, type MbArtist } from './artistProfile'

const rel = (name: string, begin: string | null, end: string | null, attributes: string[]) => ({
  type: 'member of band', direction: 'backward', 'target-type': 'artist',
  artist: { id: name, name }, begin, end, ended: end !== null, attributes,
})

describe('artist profile', () => {
  it('maps MusicBrainz instruments to the editor role names', () => {
    expect(mapRole('drums (drum set)')).toBe('Drums')
    expect(mapRole('original')).toBeNull()
    expect(mapRole('banjo')).toBe('Banjo')
  })

  it('builds the line-up with current members first and extra periods as stints', () => {
    const members = membersFromRelations([
      rel('Cliff', '1982-12-28', '1986-09-27', ['bass guitar', 'background vocals']),
      rel('James', '1981', null, ['guitar', 'lead vocals', 'original']),
      rel('Rick', '1990', '1995', ['keyboard']),
      rel('Rick', '2005', null, ['piano']),
    ], new Set(['cliff']))
    expect(members.map((m) => m.name)).toEqual(['James', 'Rick', 'Cliff'])
    expect(members[0]).toMatchObject({ roles: ['Guitar', 'Lead Vocals'], membership: 'current', joinedIn: '1981' })
    expect(members[1]).toMatchObject({ membership: 'current', joinedIn: '1990', leftIn: '1995' })
    expect(members[1].stints).toMatchObject([{ roles: ['Piano'], from: '2005' }])
    expect(members[2]).toMatchObject({ roles: ['Bass', 'Backing Vocals'], membership: 'former', leftIn: '1986', deceased: true })
  })

  it('uses Wikidata for localized origin and labels, MusicBrainz for years and genres', () => {
    const mb: MbArtist = {
      id: 'x', name: 'Band', type: 'Group', 'life-span': { begin: '1981-10-28', end: '2001', ended: true },
      'begin-area': { name: 'Los Angeles' }, area: { name: 'United States' },
      genres: [{ name: 'metal', count: 3 }, { name: 'thrash metal', count: 9 }],
      relations: [{ type: 'wikidata', url: { resource: 'https://www.wikidata.org/wiki/Q1' } }],
    }
    const id = (q: string) => ({ mainsnak: { datavalue: { value: { id: q } } } })
    const p = buildArtistProfile(mb, {
      entity: { claims: { P740: [id('Q65')], P495: [id('Q30')], P264: [id('Q9')] } },
      refs: { Q65: { labels: { es: { value: 'Los Ángeles' } } }, Q30: { labels: { es: { value: 'Estados Unidos' } } }, Q9: { labels: { en: { value: 'Elektra' } } } },
      members: {},
    }, ['es', 'en'])
    expect(p).toMatchObject({ origin: 'Los Ángeles, Estados Unidos', bandStatus: 'disbanded', activeFrom: '1981', activeTo: '2001', genres: ['thrash metal', 'metal'], labels: ['Elektra'] })
  })

  it('doesn\'t repeat the country in the origin', () => {
    expect(joinOrigin('London, England', 'England')).toBe('London, England')
    expect(joinOrigin('', 'Japan')).toBe('Japan')
  })
})

describe('members from Wikipedia', () => {
  it('merges overlapping role periods into one tenure and keeps gaps as stints', async () => {
    const { memberFromWiki } = await import('./artistProfile')
    const m = memberFromWiki({
      name: 'Dave', status: 'current', deceased: false,
      segments: [
        { roles: ['bass'], periods: [{ from: '1996', to: '1999' }, { from: '2000', to: '2017' }, { from: '2023', to: '' }] },
        { roles: ['backing vocals'], periods: [{ from: '2002', to: '2017' }] },
      ],
    }, undefined, new Set())
    expect(m).toMatchObject({ roles: ['Bass'], joinedIn: '1996', leftIn: '1999' })
    expect(m.stints).toMatchObject([{ roles: ['Bass', 'Backing Vocals'], from: '2000', to: '2017' }, { roles: ['Bass'], from: '2023', to: undefined }])
  })
})
