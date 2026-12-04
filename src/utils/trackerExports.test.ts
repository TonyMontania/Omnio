import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { parseCsv } from './csv'
import { goodreadsCsv, letterboxdCsv } from './trackerExports'
import { readGoodreads } from './goodreads'

const at = (createdAt = Date.UTC(2024, 0, 2)) => ({ createdAt })
const items = [
  { id: '1', categoryId: 'peliculas', title: 'Heat', releaseYear: '1995', rating: 4.3, finishedAt: '2024-03-01', consumed: true, tags: ['crime'], movieReview: 'Great, "really".', imdbId: 'tt0113277', ...at() },
  { id: '2', categoryId: 'peliculas', title: 'Unseen', ...at() },
  { id: '3', categoryId: 'libros', title: 'Dune', authors: ['Frank Herbert'], isbn: '978-0441013593', rating: 5, bookStatus: 'completed', finishedAt: '2023-05-04', tags: ['scifi'], bookFormat: 'paperback', ...at() },
  { id: '4', categoryId: 'libros', title: 'Later', authors: ['A', 'B'], bookStatus: 'dropped', ...at() },
] as unknown as Item[]

describe('exports for other trackers', () => {
  it('writes watched movies the way Letterboxd imports them', () => {
    const { csv, count } = letterboxdCsv(items)
    expect(count).toBe(1)
    const [head, row] = parseCsv(csv)
    expect(head).toEqual(['Title', 'Year', 'imdbID', 'Rating', 'WatchedDate', 'Rewatch', 'Tags', 'Review'])
    expect(row).toEqual(['Heat', '1995', 'tt0113277', '4.5', '2024-03-01', 'false', 'crime', 'Great, "really".'])
  })

  it('writes books the way Goodreads imports them, and reads back the same', () => {
    const { csv, count } = goodreadsCsv(items)
    expect(count).toBe(2)
    const [dune, later] = readGoodreads(csv.replace('Title,', 'Book Id,Title,').replace(/\r\nDune/, '\r\n1,Dune').replace(/\r\nLater/, '\r\n2,Later'))
    expect(dune).toMatchObject({ title: 'Dune', authors: ['Frank Herbert'], isbn: '9780441013593', rating: 5, status: 'completed', finishedAt: '2023-05-04', format: 'paperback', shelves: ['scifi'] })
    expect(later).toMatchObject({ authors: ['A', 'B'], status: 'dropped' })
  })
})
