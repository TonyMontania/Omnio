import { describe, expect, it } from 'vitest'
import { getCategoryLine } from './helpers'
import type { Item } from './index'

const novel = (extra: Partial<Item>) => ({ id: 'n', categoryId: 'light_novels', title: 'N', createdAt: 0, ...extra }) as Item

describe('light novel card line', () => {
  it('marks web novels and keeps chapter progress', () => {
    expect(getCategoryLine(novel({ novelFormat: 'web_novel', chaptersRead: '12', totalChapters: '40' }))).toBe('Web Novel · Ch. 12/40')
    expect(getCategoryLine(novel({ novelFormat: 'web_novel' }))).toBe('Web Novel')
  })

  it('shows only progress for light novels', () => {
    expect(getCategoryLine(novel({ novelFormat: 'light_novel', chaptersRead: '3' }))).toBe('Ch. 3')
    expect(getCategoryLine(novel({}))).toBeNull()
  })
})
