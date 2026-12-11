import { describe, expect, it } from 'vitest'
import { cleanVideoUrl, videoSite } from './videoLinks'

describe('run videos', () => {
  it('accepts web links only', () => {
    expect(cleanVideoUrl(' youtu.be/abc ')).toBe('https://youtu.be/abc')
    expect(cleanVideoUrl('https://www.youtube.com/watch?v=x')).toBe('https://www.youtube.com/watch?v=x')
    expect(cleanVideoUrl('javascript:alert(1)')).toBeUndefined()
    expect(cleanVideoUrl('')).toBeUndefined()
  })

  it('names the site', () => {
    expect(videoSite('https://www.youtube.com/watch?v=x')).toBe('YouTube')
    expect(videoSite('https://youtu.be/x')).toBe('YouTube')
    expect(videoSite('https://www.nicovideo.jp/watch/sm1')).toBe('Niconico')
    expect(videoSite('https://example.org/clip')).toBe('example.org')
  })
})
