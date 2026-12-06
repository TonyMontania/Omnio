import { describe, expect, it } from 'vitest'
import { trailerSearchUrl, youtubeUrl } from './trailer'

describe('trailer', () => {
  it('builds YouTube links', () => {
    expect(trailerSearchUrl('Dune: Part Two', '2024')).toBe('https://www.youtube.com/results?search_query=Dune%3A%20Part%20Two%202024%20trailer')
    expect(trailerSearchUrl('Dark ')).toBe('https://www.youtube.com/results?search_query=Dark%20trailer')
    expect(youtubeUrl('Way9Dexny3w')).toBe('https://www.youtube.com/watch?v=Way9Dexny3w')
  })
})
