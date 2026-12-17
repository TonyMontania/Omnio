import { describe, expect, it } from 'vitest'
import { albumArtists, shortArtists, splitArtists } from './artists'

const SEVEN = 'Keiichi Okabe, Keigo Hoashi, Kuniyuki Takahashi, Kakeru Ishihama, Denji Sano, Akitaka Tohyama, Chihiro Onitsuka'

describe('artists', () => {
  it('splits on the separators that mean several artists', () => {
    expect(splitArtists('Architects feat. Jon Green & Sam')).toEqual(['Architects', 'Jon Green', 'Sam'])
    expect(splitArtists('AC/DC')).toEqual(['AC/DC'])
    expect(splitArtists(undefined)).toEqual([])
  })

  it('keeps band names with "&" whole at album level', () => {
    expect(albumArtists('Simon & Garfunkel, Emi Evans')).toEqual(['Simon & Garfunkel', 'Emi Evans'])
  })

  it('shortens long lists to two names and a count', () => {
    expect(shortArtists(SEVEN)).toBe('Keiichi Okabe, Keigo Hoashi +5')
  })

  it('leaves short lists alone, since "+1" hides as much as it saves', () => {
    expect(shortArtists('Ana, Ken, Lia')).toBe('Ana, Ken, Lia')
    expect(shortArtists('AC/DC')).toBe('AC/DC')
  })
})
