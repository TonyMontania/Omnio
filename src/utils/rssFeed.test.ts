import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { buildRssFeed } from './rssFeed'

const items = [
  { id: 'a', categoryId: 'peliculas', title: 'Heat & Dust', rating: 4.5, finishedAt: '2024-03-01', movieReview: 'Loved <it>.', createdAt: 0 },
  { id: 'b', categoryId: 'libros', title: 'Dune', finishedAt: '2024-05-04T10:00:00Z', createdAt: 0 },
  { id: 'c', categoryId: 'juegos', title: 'Not yet', createdAt: 0 },
] as unknown as Item[]

describe('rss feed', () => {
  it('lists finished titles newest first, escaped', () => {
    const { xml, count } = buildRssFeed(items, 'My <list>', new Date(Date.UTC(2024, 5, 1)))
    expect(count).toBe(2)
    expect(xml.indexOf('Dune')).toBeLessThan(xml.indexOf('Heat'))
    expect(xml).toContain('<title>Heat &amp; Dust</title>')
    expect(xml).toContain('★★★★½ (4.5/5) · Loved &lt;it&gt;.')
    expect(xml).toContain('<title>My &lt;list&gt;</title>')
    expect(xml).toContain('<guid isPermaLink="false">omnio-b-2024-05-04</guid>')
    expect(xml).toContain('<pubDate>Sat, 04 May 2024 12:00:00 GMT</pubDate>')
    expect(xml).not.toContain('Not yet')
  })

  it('keeps only the 50 latest', () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ id: String(i), categoryId: 'juegos', title: `G${i}`, finishedAt: `2024-01-${String((i % 28) + 1).padStart(2, '0')}`, createdAt: 0 })) as unknown as Item[]
    expect(buildRssFeed(many, 'x').count).toBe(50)
  })
})
