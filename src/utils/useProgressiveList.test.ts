import { describe, expect, it } from 'vitest'
import { limitGroups } from './useProgressiveList'

describe('limitGroups', () => {
  const groups = [
    { key: 'a', list: [1, 2, 3] },
    { key: 'b', list: [4, 5] },
    { key: 'c', list: [6] },
  ]

  it('keeps whole groups while they fit', () => {
    const withTotals = groups.map((g) => ({ ...g, total: g.list.length }))
    expect(limitGroups(groups, 10)).toEqual(withTotals)
    expect(limitGroups(groups, 5)).toEqual(withTotals.slice(0, 2))
  })

  it('cuts the last group that crosses the limit and drops the rest', () => {
    expect(limitGroups(groups, 4)).toEqual([{ ...groups[0], total: 3 }, { key: 'b', list: [4], total: 2 }])
    expect(limitGroups(groups, 0)).toEqual([])
  })
})
