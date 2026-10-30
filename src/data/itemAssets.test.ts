import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { findOrphanedItemAssets, isLocalAssetPath, persistItemImages } from './itemAssets'

const item = (over: Partial<AnyItem>): AnyItem => ({ id: 'x', categoryId: 'videojuegos', title: 'Celeste', createdAt: 0, ...over } as AnyItem)

describe('isLocalAssetPath', () => {
  it('accepts asset paths and rejects everything else', () => {
    expect(isLocalAssetPath('games/cover/Celeste cover.jpg')).toBe(true)
    for (const v of ['data:image/png;base64,AA', 'https://x/y.jpg', 'blob:abc', 'file:///c', 'omnio-asset://a', '', undefined, null]) {
      expect(isLocalAssetPath(v)).toBe(false)
    }
  })
})

describe('persistItemImages', () => {
  it('saves uploads as files named after the item and keeps existing paths', async () => {
    const calls: string[] = []
    const out = await persistItemImages(item({
      cover: 'data:image/png;base64,AA',
      bannerImage: 'games/banner/old.jpg',
      volumeCovers: [{ id: 'v', number: '2', cover: 'data:image/png;base64,BB' }],
    }), async (cat, kind, _data, base) => { calls.push(`${cat}|${kind}|${base}`); return `${kind}.jpg` })
    expect(out.cover).toBe('cover.jpg')
    expect(out.bannerImage).toBe('games/banner/old.jpg')
    expect(out.volumeCovers?.[0].cover).toBe('volume.jpg')
    expect(calls).toHaveLength(2)
    expect(calls[0]).toContain('videojuegos|cover|')
  })

  it('keeps the upload when it could not be saved', async () => {
    const out = await persistItemImages(item({ cover: 'data:image/png;base64,AA' }), async () => null)
    expect(out.cover).toBe('data:image/png;base64,AA')
  })
})

describe('findOrphanedItemAssets', () => {
  it('lists replaced and removed files, never remote ones', () => {
    const before = item({
      cover: 'a/cover.jpg', logoImage: 'https://remote/logo.png',
      volumeCovers: [{ id: '1', number: '1', cover: 'a/v1.jpg' }, { id: '2', number: '2', cover: 'a/v2.jpg' }],
    })
    const after = item({
      cover: 'a/cover-new.jpg', logoImage: undefined,
      volumeCovers: [{ id: '1', number: '1', cover: 'a/v1.jpg' }],
    })
    expect(findOrphanedItemAssets(before, after)).toEqual(['a/cover.jpg', 'a/v2.jpg'])
  })

  it('finds nothing for a new item', () => {
    expect(findOrphanedItemAssets(undefined, item({ cover: 'a.jpg' }))).toEqual([])
  })
})
