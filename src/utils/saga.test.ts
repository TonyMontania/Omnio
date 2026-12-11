import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { compareSaga, missingVolumes, sagaBooks, sagaNumber } from './saga'

const book = (title: string, saga?: string, sagaIndex?: string) => ({ id: title, categoryId: 'libros', title, saga, sagaIndex, createdAt: 0 }) as AnyItem

describe('saga order', () => {
  it('reads volume numbers however they were typed', () => {
    expect(sagaNumber('2')).toBe(2)
    expect(sagaNumber('2.5')).toBe(2.5)
    expect(sagaNumber('Vol. 3')).toBe(3)
    expect(sagaNumber('1-2')).toBe(1)
    expect(sagaNumber('IV')).toBe(4)
    expect(sagaNumber('Book IX')).toBe(9)
    expect(sagaNumber('')).toBeUndefined()
    expect(sagaNumber('prequel')).toBeUndefined()
  })

  it('lists a series in volume order', () => {
    const items = [book('Words of Radiance', 'The Stormlight Archive', '2'), book('Edgedancer', 'the stormlight archive ', '2.5'), book('The Way of Kings', 'The Stormlight Archive', '1'), book('Dune', 'Dune', '1'), book('Novella', 'The Stormlight Archive')]
    expect(sagaBooks(items, 'The Stormlight Archive').map((b) => b.title)).toEqual(['The Way of Kings', 'Words of Radiance', 'Edgedancer', 'Novella'])
    expect(sagaBooks(items, '')).toEqual([])
  })

  it('finds gaps in the numbering', () => {
    expect(missingVolumes([book('a', 's', '1'), book('b', 's', '4'), book('c', 's', '2.5')])).toEqual([2, 3])
    expect(missingVolumes([book('a', 's')])).toEqual([])
  })

  it('sorts a library by series, unnumbered and series-less last', () => {
    const list = [book('Solo'), book('B2', 'B', '2'), book('A1', 'A', '1'), book('B1', 'B', '1')]
    expect(list.sort(compareSaga).map((b) => b.title)).toEqual(['A1', 'B1', 'B2', 'Solo'])
  })
})
