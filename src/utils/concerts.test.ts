import { describe, expect, it } from 'vitest'
import type { AnyItem, MusicArtist } from '../types'
import { byDate, libraryArtists, readConcerts } from './concerts'

const event = (id: string, acts: string[], date: string) => ({
  id, name: `${acts[0]} live`, url: `https://tm/${id}`, dates: { start: { localDate: date, localTime: '21:00:00' } },
  _embedded: { attractions: acts.map((name) => ({ name })), venues: [{ name: 'Movistar Arena', city: { name: 'Buenos Aires' }, country: { name: 'Argentina' } }] },
})

describe('concerts', () => {
  it('keeps shows where the artist plays', () => {
    const raw = { _embedded: { events: [event('1', ['The Cure'], '2027-03-02'), event('2', ['Cure Tribute Band'], '2027-03-03'), event('3', ['Festival', 'Cure'], '2027-04-01')] } }
    expect(readConcerts(raw, 'The Cure')).toEqual([
      { id: '1', artist: 'The Cure', name: 'The Cure live', date: '2027-03-02', time: '21:00', venue: 'Movistar Arena', city: 'Buenos Aires', country: 'Argentina', url: 'https://tm/1' },
      expect.objectContaining({ id: '3' }),
    ])
    expect(readConcerts({}, 'X')).toEqual([])
  })

  it('lists each artist once and sorts shows by date', () => {
    const artists = [{ id: 'a', name: 'Radiohead', createdAt: 0 }] as MusicArtist[]
    const items = [{ categoryId: 'musica', artist: 'radiohead', title: 'OK Computer' }, { categoryId: 'musica', artist: 'Björk', title: 'Homogenic' }] as AnyItem[]
    expect(libraryArtists(artists, items)).toEqual(['Radiohead', 'Björk'])
    const a = { id: '1', artist: 'A', name: 'A', date: '2027-05-01' }
    const b = { id: '2', artist: 'B', name: 'B', date: '2027-01-01' }
    expect(byDate([a, b, a]).map((c) => c.id)).toEqual(['2', '1'])
  })
})
