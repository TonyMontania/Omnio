import { describe, expect, it } from 'vitest'
import { isAlbumLikeMusic } from './helpers'

describe('isAlbumLikeMusic', () => {
  it('gives soundtracks a tracklist like any album', () => {
    for (const type of ['album', 'ep', 'ost', 'live', 'recopilation'] as const) expect(isAlbumLikeMusic(type)).toBe(true)
  })

  it('leaves singles and untyped items out', () => {
    expect(isAlbumLikeMusic('single')).toBe(false)
    expect(isAlbumLikeMusic(undefined)).toBe(false)
  })
})
