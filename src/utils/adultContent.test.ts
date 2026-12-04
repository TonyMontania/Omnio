import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { adultCover, isAdultItem } from './adultContent'

const item = (over: Partial<AnyItem>) => ({ id: 'x', categoryId: 'peliculas', title: 'X', createdAt: 0, ...over }) as AnyItem

describe('adult content', () => {
  it('tells adult titles by their marks and ratings', () => {
    expect(isAdultItem(item({ nsfw: true }))).toBe(true)
    expect(isAdultItem(item({ ageRating: 'ao' }))).toBe(true)
    expect(isAdultItem(item({ contentRating: 'NC-17' }))).toBe(true)
    expect(isAdultItem(item({ contentRating: 'R' }))).toBe(false)
    expect(isAdultItem(item({ ageRating: 'm' }))).toBe(false)
    expect(isAdultItem(undefined)).toBe(false)
  })

  it('marks only adult covers', () => {
    expect(adultCover(item({ nsfw: true }))).toEqual({ 'data-adult': '' })
    expect(adultCover(item({}))).toEqual({})
  })
})
