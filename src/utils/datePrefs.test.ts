import { afterEach, describe, expect, it } from 'vitest'
import { firstWeekday, leadingBlanks, orderWeek, setDatePrefs, shortDate } from './datePrefs'

const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

describe('date preferences', () => {
  afterEach(() => setDatePrefs(undefined, undefined))

  it('reorders the week from the chosen first day', () => {
    setDatePrefs('monday', undefined)
    expect(orderWeek(WEEK)).toEqual(WEEK)
    setDatePrefs('sunday', undefined)
    expect(orderWeek(WEEK)[0]).toBe('sun')
    expect(orderWeek(WEEK)[6]).toBe('sat')
    setDatePrefs('saturday', undefined)
    expect(orderWeek(WEEK).slice(0, 2)).toEqual(['sat', 'sun'])
  })

  it('counts the blank cells before the 1st', () => {
    const jan2026 = new Date(2026, 0, 1) // a Thursday
    setDatePrefs('monday', undefined)
    expect(firstWeekday()).toBe(1)
    expect(leadingBlanks(jan2026)).toBe(3)
    setDatePrefs('sunday', undefined)
    expect(leadingBlanks(jan2026)).toBe(4)
    setDatePrefs('saturday', undefined)
    expect(leadingBlanks(jan2026)).toBe(5)
  })

  it('writes short dates in the chosen order', () => {
    const d = new Date(2026, 0, 5)
    setDatePrefs(undefined, 'dmy')
    expect(shortDate(d)).toBe('05/01/2026')
    setDatePrefs(undefined, 'mdy')
    expect(shortDate(d)).toBe('01/05/2026')
    setDatePrefs(undefined, 'ymd')
    expect(shortDate(d)).toBe('2026-01-05')
    expect(shortDate(new Date('nope'))).toBe('')
  })
})
