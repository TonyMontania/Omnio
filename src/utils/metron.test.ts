import { describe, expect, it } from 'vitest'
import { creators, seriesPatch } from './metron'

describe('Metron', () => {
  it('fills a comic from its series and first issue', () => {
    const first = { id: 1, credits: [
      { creator: 'Brian K. Vaughan', role: [{ name: 'Writer' }] },
      { creator: 'Fiona Staples', role: [{ name: 'Artist' }, { name: 'Cover' }] },
      { creator: 'Fonografiks', role: [{ name: 'Letterer' }] },
    ] }
    expect(creators(first)).toEqual({ writers: ['Brian K. Vaughan'], artists: ['Fiona Staples'] })
    expect(seriesPatch({
      id: 2491, name: 'Saga', year_began: 2012, status: 'Ongoing', issue_count: 66, desc: 'Space opera.',
      publisher: { name: 'Image' }, imprint: null, genres: [{ name: 'Science Fiction' }],
    }, first)).toEqual({
      title: 'Saga', mangaDescription: 'Space opera.', releaseYear: '2012', totalChapters: '66', pubStatus: 'publishing',
      magazine: 'Image', genres: ['Science Fiction'], authors: ['Brian K. Vaughan'], mangaArtists: ['Fiona Staples'], metronId: 2491,
    })
  })
})
