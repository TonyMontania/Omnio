import { describe, expect, it } from 'vitest'
import { bookPatch, readHits, readUserBook } from './hardcover'

const book = {
  id: 427, title: 'The Way of Kings', description: 'Roshar.', pages: 1007, release_year: 2010,
  cached_image: { url: 'https://assets.hardcover.app/wok.jpg' },
  cached_contributors: [{ author: { name: 'Brandon Sanderson' }, contribution: null }, { author: { name: 'Jane Doe' }, contribution: 'Translator' }, { author: { name: 'Kate Reading' }, contribution: 'Narrator' }],
  cached_featured_series: { position: 1, series: { name: 'The Stormlight Archive' } },
  cached_tags: { Genre: [{ tag: 'Fantasy' }, { tag: 'Epic' }] },
  default_physical_edition: { isbn_13: '9780765326355', publisher: { name: 'Tor' }, edition_format: 'Hardcover' },
}

describe('hardcover', () => {
  it('turns a book into Books fields', () => {
    expect(bookPatch(book)).toEqual({
      title: 'The Way of Kings', authors: ['Brandon Sanderson'], translator: 'Jane Doe', description: 'Roshar.',
      releaseYear: '2010', totalPages: '1007', isbn: '9780765326355', publisher: 'Tor', bookFormat: 'hardcover',
      saga: 'The Stormlight Archive', sagaIndex: '1', genres: ['Fantasy', 'Epic'],
    })
  })

  it('reads search hits', () => {
    const results = { hits: [{ document: { id: '427', title: 'The Way of Kings', author_names: ['Brandon Sanderson'], release_year: 2010, image: { url: 'x.jpg' }, featured_series: { position: 1, series: { name: 'Stormlight' } } } }, { document: { title: 'No id' } }] }
    expect(readHits(results)).toEqual([{ id: 427, title: 'The Way of Kings', authors: ['Brandon Sanderson'], year: 2010, pages: undefined, cover: 'x.jpg', series: 'Stormlight #1' }])
  })

  it('reads library entries and leaves ignored books out', () => {
    const entry = { status_id: 3, rating: '4.5', date_added: '2024-01-02', last_read_date: '2024-03-01', review_raw: 'Great', first_started_reading_date: '2024-01-10', book, edition: { pages: 1258, edition_format: 'Kindle Edition' } }
    expect(readUserBook(entry)).toMatchObject({ key: '427', status: 'completed', rating: 4.5, startedAt: '2024-01-10', finishedAt: '2024-03-01', review: 'Great', cover: 'https://assets.hardcover.app/wok.jpg', patch: { totalPages: '1258', bookFormat: 'ebook', isbn: undefined } })
    expect(readUserBook({ ...entry, status_id: 6 })).toBeNull()
  })
})
