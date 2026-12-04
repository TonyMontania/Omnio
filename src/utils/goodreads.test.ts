import { describe, expect, it } from 'vitest'
import { bookFormatOf, isGoodreadsCsv, readGoodreads, splitSeries } from './goodreads'

const CSV = [
  'Book Id,Title,Author,Author l-f,Additional Authors,ISBN,ISBN13,My Rating,Average Rating,Publisher,Binding,Number of Pages,Year Published,Original Publication Year,Date Read,Date Added,Bookshelves,Bookshelves with positions,Exclusive Shelf,My Review,Spoiler,Private Notes,Read Count,Owned Copies',
  '7235533,"The Way of Kings (The Stormlight Archive, #1)",Brandon Sanderson,"Sanderson, Brandon",,"=""0765326353""","=""9780765326355""",5,4.65,Tor Books,Hardcover,1007,2010,2010,2021/03/14,2020/12/01,"fantasy, favorites","fantasy (#3), favorites (#1)",read,Loved it.<br/>Long though.,,Reread soon,2,1',
  '1,Dune,Frank Herbert,"Herbert, Frank",,,,0,4.2,Ace,Kindle Edition,0,1990,1965,,2022/01/02,,,currently-reading,,,,0,0',
  '2,Some Book,Someone,,,,,0,3,,Paperback,200,2001,,,2022/01/02,dnf,dnf (#1),dnf,,,,0,0',
].join('\n')

describe('Goodreads library export', () => {
  it('tells a Goodreads export', () => {
    expect(isGoodreadsCsv(CSV)).toBe(true)
    expect(isGoodreadsCsv('Title,Authors,Read Status\nX,Y,read')).toBe(false)
  })

  it('reads every book with its shelves, series and edition', () => {
    const [kings, dune, dnf] = readGoodreads(CSV)
    expect(kings).toMatchObject({
      title: 'The Way of Kings', saga: 'The Stormlight Archive', sagaIndex: '1', authors: ['Brandon Sanderson'],
      status: 'completed', rating: 5, finishedAt: '2021-03-14', addedAt: '2020-12-01', isbn: '9780765326355',
      publisher: 'Tor Books', format: 'hardcover', pages: '1007', year: '2010', shelves: ['fantasy', 'favorites'],
      review: 'Loved it.\nLong though.', notes: 'Reread soon', readCount: 2,
    })
    expect(dune).toMatchObject({ title: 'Dune', status: 'reading', rating: undefined, format: 'ebook', pages: undefined, year: '1965', isbn: undefined })
    // A shelf of your own named like a status sets it.
    expect(dnf).toMatchObject({ status: 'dropped', shelves: ['dnf'] })
  })

  it('splits series and reads bindings', () => {
    expect(splitSeries('Words of Radiance (The Stormlight Archive #2)')).toEqual({ title: 'Words of Radiance', saga: 'The Stormlight Archive', sagaIndex: '2' })
    expect(splitSeries('Plain Title')).toEqual({ title: 'Plain Title' })
    expect(bookFormatOf('Audible Audio')).toBe('audiobook')
    expect(bookFormatOf('Mass Market Paperback')).toBe('paperback')
  })
})
