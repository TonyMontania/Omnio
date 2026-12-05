import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { guideSteps, showGuide } from './guideSteps'

const base = { items: [] as Item[], homeCustomized: false, autoBackup: false, synced: false, mobile: false }
const item = (p: Partial<Item>) => ({ id: 'a', title: 'A', categoryId: 'anime', createdAt: 0, ...p } as Item)

describe('getting started steps', () => {
  it('ticks steps off from the library', () => {
    const steps = guideSteps({ ...base, items: [item({ cover: 'c.jpg' })], homeCustomized: true })
    expect(steps.filter((s) => s.done).map((s) => s.id)).toEqual(['add', 'fetch', 'home'])
  })

  it('asks phones to sync instead of setting up backups', () => {
    expect(guideSteps({ ...base, mobile: true }).map((s) => s.id)).toContain('sync')
    expect(guideSteps(base).map((s) => s.id)).toContain('backup')
  })

  it('shows on its own only while steps remain on a young library', () => {
    const open = guideSteps(base)
    expect(showGuide(undefined, open, 3)).toBe(true)
    expect(showGuide(undefined, open, 80)).toBe(false)
    expect(showGuide('hidden', open, 3)).toBe(false)
    const done = open.map((s) => ({ ...s, done: true }))
    expect(showGuide('auto', done, 3)).toBe(false)
    expect(showGuide('shown', done, 80)).toBe(true)
  })
})
