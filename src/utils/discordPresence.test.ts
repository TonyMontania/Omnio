import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { presenceActivity } from './discordPresence'

const game = { id: 'g', categoryId: 'videojuegos', title: 'Hades' } as AnyItem
const adult = { id: 'a', categoryId: 'anime', title: 'Secret', nsfw: true } as unknown as AnyItem
const show = { id: 's', categoryId: 'anime', title: 'Frieren' } as AnyItem

describe('presenceActivity', () => {
  it('shows nothing when off', () => {
    expect(presenceActivity({ mode: 'off', running: { item: game, since: 0 }, openedAt: 0 })).toBeNull()
  })

  it('shows a running game with its start time', () => {
    const a = presenceActivity({ mode: 'playing', running: { item: game, since: 10_000 }, openedAt: 0 })!
    expect(a.details).toContain('Hades')
    expect(a.timestamps?.start).toBe(10)
  })

  it('shows only games in the "playing" mode', () => {
    expect(presenceActivity({ mode: 'playing', viewing: show, openedAt: 0 })).toBeNull()
  })

  it('shows the open title, but never an adult one', () => {
    expect(presenceActivity({ mode: 'all', viewing: show, openedAt: 0 })?.details).toBe('Frieren')
    const hidden = presenceActivity({ mode: 'all', viewing: adult, openedAt: 0 })!
    expect(JSON.stringify(hidden)).not.toContain('Secret')
  })
})
