import { describe, it, expect } from 'vitest'
import { studioWorks, studioStats, bestRatedStudios, averageOf } from './studioWorks'
import type { Item } from '../types'

const a = (id: string, studios: string[], rating?: number, airedFrom?: string): Item =>
  ({ id, categoryId: 'anime', title: id, createdAt: 0, tags: [], studios, rating, airedFrom } as Item)

const lib = [
  a('fmab', ['Bones'], 5, '2009-04-05'),
  a('mob', ['Bones'], 4, '2016-07-11'),
  a('ouran', ['bones '], undefined, '2006-04-04'),
  a('kgk', ['Kyoto Animation'], 4.5),
  a('hyouka', ['Kyoto Animation'], 3.5),
  a('collab', ['Bones', 'Kyoto Animation'], 3),
]

describe('studioWorks', () => {
  it('lists the other entries by each studio, newest first, ignoring case', () => {
    const [bones] = studioWorks(lib[0], lib)
    expect(bones.studio).toBe('Bones')
    expect(bones.others.map((i) => i.id)).toEqual(['mob', 'ouran', 'collab'])
    expect(bones.average).toBe(4)
    expect(bones.rated).toBe(3)
  })

  it('skips studios with nothing else in the library', () => {
    expect(studioWorks(a('solo', ['Trigger'], 4), lib)).toEqual([])
  })

  it('counts the open entry even when it is not in the list yet', () => {
    const [kyoani] = studioWorks(a('new', ['Kyoto Animation'], 5), lib)
    expect(kyoani.others).toHaveLength(3)
    expect(kyoani.average).toBeCloseTo(4)
  })
})

describe('studio stats', () => {
  it('averages only rated entries', () => {
    expect(averageOf([a('x', []), a('y', [], 2)])).toEqual({ average: 2, rated: 1 })
    expect(averageOf([a('x', [])])).toEqual({ average: null, rated: 0 })
  })

  it('ranks studios by count with their average', () => {
    expect(studioStats(lib)).toEqual([
      { name: 'Bones', count: 4, average: 4 },
      { name: 'Kyoto Animation', count: 3, average: 3.67 },
    ])
  })

  it('ranks best-rated studios with enough rated entries', () => {
    expect(bestRatedStudios(lib, 3).map((s) => s.name)).toEqual(['Bones', 'Kyoto Animation'])
    expect(bestRatedStudios(lib, 4)).toEqual([])
  })
})
