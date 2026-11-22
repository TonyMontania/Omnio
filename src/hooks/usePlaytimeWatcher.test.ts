import { describe, expect, it } from 'vitest'
import { parsePlayTime } from '../insights/stats'
import { toPlayTime } from './usePlaytimeWatcher'

describe('toPlayTime', () => {
  it('writes minutes back as H.MM and round-trips', () => {
    expect(toPlayTime(0)).toBe('0.00')
    expect(toPlayTime(65)).toBe('1.05')
    expect(toPlayTime(1369)).toBe('22.49')
    expect(parsePlayTime(toPlayTime(parsePlayTime('22.49') + 12))).toBe(1381)
  })
})
