import { describe, expect, it } from 'vitest'
import { withMainArtist } from './trackArtist'

describe('withMainArtist', () => {
  it('fills empty songs and keeps the artists already there', () => {
    expect(withMainArtist('', 'Metallica')).toBe('Metallica')
    expect(withMainArtist(undefined, 'Metallica')).toBe('Metallica')
    expect(withMainArtist('Metallica feat. Lou Reed', 'Metallica')).toBe('Metallica feat. Lou Reed')
    expect(withMainArtist('Lou Reed', 'Metallica')).toBe('Metallica, Lou Reed')
    expect(withMainArtist('Bjork', 'Björk')).toBe('Bjork')
  })

  it('matches whole names only', () => {
    expect(withMainArtist('Mewithoutyou', 'Me')).toBe('Me, Mewithoutyou')
    expect(withMainArtist('Kiss & Ace Frehley', 'Kiss')).toBe('Kiss & Ace Frehley')
    expect(withMainArtist('Lou Reed', '')).toBe('Lou Reed')
  })
})
