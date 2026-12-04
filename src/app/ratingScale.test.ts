import { describe, expect, it } from 'vitest'
import { fromScale, pickerSteps, ratingText, toScale } from './ratingScale'

describe('rating scales', () => {
  it('shows the stored 0-5 rating on each scale', () => {
    expect(ratingText(4.5)).toBe('★ 4.5')
    expect(ratingText(4.5, 'whole')).toBe('★ 4.5')
    expect(ratingText(4.5, 'ten')).toBe('9/10')
    expect(ratingText(4.3, 'ten')).toBe('8.6/10')
    expect(ratingText(4.5, 'hundred')).toBe('90/100')
  })

  it('turns entered values back into 0-5 and survives a round trip', () => {
    expect(fromScale(7, 'ten')).toBe(3.5)
    expect(fromScale(87, 'hundred')).toBe(4.35)
    expect(fromScale(250, 'hundred')).toBe(5)
    expect(toScale(fromScale(87, 'hundred'), 'hundred')).toBe(87)
    expect(toScale(fromScale(7, 'ten'), 'ten')).toBe(7)
  })

  it('offers the right picks', () => {
    expect(pickerSteps('whole')).toEqual([1, 2, 3, 4, 5])
    expect(pickerSteps('ten')?.map((v) => toScale(v, 'ten'))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(pickerSteps('hundred')).toBeNull()
  })
})
