import { describe, it, expect } from 'vitest'
import { galleryKey, galleryUrls, swapGallery, type Gallery } from './gallery'
import { swapKept } from './webMirror'

const g: Gallery = {
  page: 'https://genshin-impact.fandom.com/wiki/Hu_Tao/Gallery',
  sections: [
    { title: 'Splash', items: [{ url: 'https://x/a.png', thumb: 'https://x/a-small.png' }, { url: 'https://x/b.png' }] },
    { title: 'Animated', items: [{ url: '', spine: { key: 'k', versions: [{ store: 'google', base: 'https://cdn/k' }], background: false } }] },
  ],
}

describe('offline galleries', () => {
  it('lists every picture address', () => {
    expect(galleryUrls(g).filter(Boolean)).toEqual(['https://x/a.png', 'https://x/a-small.png', 'https://x/b.png'])
  })

  it('swaps kept addresses and leaves the rest', () => {
    const kept = new Map([['https://x/a.png', 'http://omnio-web.localhost/Gacha/Web/x/a.png']])
    const out = swapGallery(g, swapKept(kept))
    expect(out.sections[0].items[0]).toMatchObject({ url: 'http://omnio-web.localhost/Gacha/Web/x/a.png', thumb: 'https://x/a-small.png' })
    expect(out.sections[0].items[1].url).toBe('https://x/b.png')
    expect(out.sections[1].items[0].spine?.versions[0].base).toBe('https://cdn/k')
  })

  it('keeps each character of each game apart', () => {
    expect(galleryKey({ preset: 'genshin' }, 'Hu Tao')).not.toBe(galleryKey({ preset: 'genshin' }, 'Furina'))
    expect(galleryKey({ preset: 'genshin', wikis: ['other'] }, 'Hu Tao')).not.toBe(galleryKey({ preset: 'genshin' }, 'Hu Tao'))
  })
})
