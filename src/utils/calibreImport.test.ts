import { describe, expect, it } from 'vitest'
import { calibreItem, formatOf, indexText } from './calibreImport'

describe('calibre import', () => {
  it('turns a Calibre book into a Books item', () => {
    expect(calibreItem({
      id: 1, title: 'The Way of Kings', authors: ['Brandon Sanderson'], year: '2010', publisher: 'Tor',
      series: 'The Stormlight Archive', seriesIndex: 1, tags: ['Fantasy'], rating: 4, description: '<p>Roshar.</p>',
      isbn: '9780765326355', formats: ['EPUB', 'AZW3'], pages: '1007', read: true,
    })).toEqual({
      title: 'The Way of Kings', authors: ['Brandon Sanderson'], releaseYear: '2010', publisher: 'Tor',
      saga: 'The Stormlight Archive', sagaIndex: '1', tags: ['Fantasy'], rating: 4, description: 'Roshar.',
      isbn: '9780765326355', bookFormat: 'ebook', totalPages: '1007', bookStatus: 'completed', consumed: true,
    })
  })

  it('reads formats and series numbers', () => {
    expect(formatOf(['M4B'])).toBe('audiobook')
    expect(formatOf([])).toBeUndefined()
    expect(indexText(2.5)).toBe('2.5')
    expect(calibreItem({ id: 2, title: 'Notes', authors: [], tags: [], formats: [], seriesIndex: 1 })).toMatchObject({ saga: undefined, sagaIndex: undefined, bookStatus: 'plan_to_read' })
  })
})
