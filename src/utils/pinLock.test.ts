import { describe, expect, it } from 'vitest'
import { checkPin, createPinLock, isValidPin } from './pinLock'

describe('pin lock', () => {
  it('accepts 4 to 8 digits only', () => {
    expect(isValidPin('1234')).toBe(true)
    expect(isValidPin('12345678')).toBe(true)
    expect(isValidPin('123')).toBe(false)
    expect(isValidPin('123456789')).toBe(false)
    expect(isValidPin('12a4')).toBe(false)
  })

  it('saves a salted hash, not the PIN', async () => {
    const a = await createPinLock('2468', 1000)
    const b = await createPinLock('2468', 1000)
    expect(JSON.stringify(a)).not.toContain('2468')
    expect(a.salt).not.toBe(b.salt)
    expect(a.hash).not.toBe(b.hash)
  })

  it('checks the right PIN and rejects others', async () => {
    const lock = await createPinLock('2468', 1000)
    expect(await checkPin('2468', lock)).toBe(true)
    expect(await checkPin('2469', lock)).toBe(false)
    expect(await checkPin('', lock)).toBe(false)
  })
})
