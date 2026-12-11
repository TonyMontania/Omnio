import { describe, expect, it } from 'vitest'
import { coverOf, volumePatch } from './googleBooks'

const volume = {
  id: 'abc',
  volumeInfo: {
    title: 'Rayuela', authors: ['Julio Cortázar'], publisher: 'Alfaguara', publishedDate: '2013-05-07',
    description: '<p>Una novela <b>abierta</b>.</p><p>Se lee en dos órdenes.</p>', pageCount: 736,
    categories: ['Fiction / Literary', 'Fiction / General'],
    industryIdentifiers: [{ type: 'ISBN_10', identifier: '8420406821' }, { type: 'ISBN_13', identifier: '9788420406824' }],
    imageLinks: { thumbnail: 'http://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api', large: 'http://books.google.com/books/content?id=abc&img=1&zoom=3&edge=curl' },
  },
}

describe('google books', () => {
  it('fills Books fields from a volume', () => {
    expect(volumePatch(volume)).toEqual({
      title: 'Rayuela', authors: ['Julio Cortázar'], publisher: 'Alfaguara', description: 'Una novela abierta.\nSe lee en dos órdenes.',
      releaseYear: '2013', releaseDate: '2013-05-07', totalPages: '736', isbn: '9788420406824', genres: ['Literary'],
    })
  })

  it('takes the largest cover over https without the page curl', () => {
    expect(coverOf(volume)).toBe('https://books.google.com/books/content?id=abc&img=1&zoom=3')
    expect(coverOf({ id: 'x' })).toBeUndefined()
  })
})
