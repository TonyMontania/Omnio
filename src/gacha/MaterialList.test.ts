import { describe, expect, it } from 'vitest'
import { sortMaterials } from './MaterialList'

describe('sortMaterials', () => {
  it('puts currency first, then the game order, then the rarest', () => {
    const list = sortMaterials([
      { name: 'Orirock Cube', count: 5, order: 100039, rarity: 2 },
      { name: 'Skill Summary - 3', count: 8, order: 80001, rarity: 4 },
      { name: 'LMD', count: 30000, order: 0, rarity: 4 },
      { name: 'Hero\'s Wit', count: 3, rarity: 4 },
      { name: 'Crown of Insight', count: 1, rarity: 5 },
      { name: 'Mora', count: 100 },
    ])
    expect(list.map((m) => m.name)).toEqual(['LMD', 'Mora', 'Skill Summary - 3', 'Orirock Cube', 'Crown of Insight', 'Hero\'s Wit'])
  })
})
