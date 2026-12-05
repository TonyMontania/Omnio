import { describe, expect, it } from 'vitest'
import { imageLinkFrom } from './webImage'

describe('image links from a browser drag or paste', () => {
  it('takes the <img> source from dragged HTML', () => {
    const html = '<a href="https://site/page"><img alt="x" src="https://cdn.site/cover.jpg?w=600&amp;h=900"></a>'
    expect(imageLinkFrom(html, 'https://site/page')).toBe('https://cdn.site/cover.jpg?w=600&h=900')
  })

  it('falls back to the first link of a uri-list, skipping comments', () => {
    expect(imageLinkFrom('', '# dragged\r\nhttps://img.site/a.png\r\n')).toBe('https://img.site/a.png')
  })

  it('accepts data images and ignores plain text', () => {
    expect(imageLinkFrom('', 'data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA')
    expect(imageLinkFrom('', 'just some words')).toBeNull()
  })
})
