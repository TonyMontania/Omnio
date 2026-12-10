import { describe, expect, it } from 'vitest'
import { readKavita, readKomga } from './readingServer'

describe('Komga', () => {
  it('reads series with their people, progress and library', () => {
    const items = readKomga({
      libraries: [{ id: 'L1', name: 'Manga' }, { id: 'L2', name: 'Comics' }],
      series: [
        {
          id: 's1', libraryId: 'L1', name: 'berserk', booksCount: 41, booksReadCount: 41, booksInProgressCount: 0,
          metadata: { title: 'Berserk', status: 'ENDED', summary: 'Guts.', publisher: 'Hakusensha', genres: ['Dark fantasy'], tags: ['seinen'], totalBookCount: 41, language: 'ja', alternateTitles: [{ label: 'ja', title: 'ベルセルク' }] },
          booksMetadata: { authors: [{ name: 'Kentaro Miura', role: 'writer' }, { name: 'Kentaro Miura', role: 'penciller' }], releaseDate: '1990-11-26' },
        },
        { id: 's2', libraryId: 'L1', name: 'Tower', booksCount: 3, booksReadCount: 1, metadata: { title: 'Tower of God', status: 'ONGOING', language: 'ko' } },
        { id: 's3', libraryId: 'L2', name: 'Saga', booksCount: 60, booksReadCount: 0, booksInProgressCount: 1, metadata: { title: 'Saga', status: 'ONGOING' } },
      ],
    })
    expect(items.map((i) => [i.categoryId, i.title])).toEqual([['manga', 'Berserk'], ['manhwa', 'Tower of God'], ['comics_west', 'Saga']])
    expect(items[0]).toMatchObject({
      authors: ['Kentaro Miura'], mangaArtists: ['Kentaro Miura'], publisher: 'Hakusensha', pubStatus: 'finished',
      volumesRead: '41', totalVolumes: '41', mangaStatus: 'completed', releaseDate: '1990-11-26', alternativeTitles: ['ベルセルク'],
    })
    expect(items[1]).toMatchObject({ volumesRead: '1', mangaStatus: 'reading' })
    expect(items[2]).toMatchObject({ mangaStatus: 'reading' })
    expect((items[2] as unknown as Record<string, unknown>).chaptersRead).toBeUndefined()
  })
})

describe('Kavita', () => {
  it('reads series by their library, with pages read and the rating', () => {
    const items = readKavita({
      libraries: [{ id: 1, name: 'Webtoons' }],
      series: [
        { id: 1, name: 'Solo Leveling', libraryId: 1, pages: 300, pagesRead: 300, userRating: 4.5, latestReadDate: '2026-01-02T10:00:00' },
        { id: 2, name: 'Omniscient Reader', libraryId: 1, libraryName: 'Webtoons', pages: 900, pagesRead: 0 },
      ],
    })
    expect(items.map((i) => [i.categoryId, i.title])).toEqual([['manhwa', 'Solo Leveling'], ['manhwa', 'Omniscient Reader']])
    expect(items[0]).toMatchObject({ rating: 4.5, mangaStatus: 'completed', finishedAt: '2026-01-02' })
    expect(items[1]).toMatchObject({ mangaStatus: 'plan_to_read' })
  })
})
