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

describe('pull list', () => {
  it('finds the week around a day', async () => {
    const { weekOf } = await import('./metron')
    expect(weekOf(new Date(2026, 11, 10))).toEqual({ from: '2026-12-06', to: '2026-12-12', wednesday: '2026-12-09' })
    expect(weekOf(new Date(2026, 11, 6)).from).toBe('2026-12-06')
  })

  it('follows linked comics that are still going', async () => {
    const { followedSeries } = await import('./metron')
    const items = [
      { categoryId: 'comics_west', title: 'Saga', metronId: 1, mangaStatus: 'reading' },
      { categoryId: 'comics_west', title: 'Done', metronId: 2, mangaStatus: 'completed' },
      { categoryId: 'comics_west', title: 'Unlinked', mangaStatus: 'reading' },
      { categoryId: 'manga', title: 'Manga', metronId: 3, mangaStatus: 'reading' },
    ]
    expect(followedSeries(items).map((i) => i.title)).toEqual(['Saga'])
  })
})
