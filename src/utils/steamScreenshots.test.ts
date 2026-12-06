import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { newShots, steamShotsAppId } from './steamScreenshots'

describe('steamScreenshots', () => {
  it('skips files already in the gallery', () => {
    const files = [
      { path: 'a/20240101_1.jpg', name: '20240101_1.jpg', takenAt: 1 },
      { path: 'a/20240102_1.jpg', name: '20240102_1.jpg', takenAt: 2 },
    ]
    const gallery = [{ id: 'x', filename: '20240101_1.JPG', path: 'p', addedAt: '' }]
    expect(newShots(files, gallery).map((f) => f.name)).toEqual(['20240102_1.jpg'])
  })

  it('needs a titled game with a Steam store link', () => {
    const game = { id: '1', categoryId: 'videojuegos', title: 'Celeste', createdAt: 0, storeLinks: [{ id: 's', store: 'steam', url: 'https://store.steampowered.com/app/504230/Celeste/' }] } as AnyItem
    expect(steamShotsAppId(game)).toBe('504230')
    expect(steamShotsAppId({ ...game, storeLinks: [] } as AnyItem)).toBeNull()
    expect(steamShotsAppId({ ...game, categoryId: 'peliculas' } as AnyItem)).toBeNull()
  })
})
