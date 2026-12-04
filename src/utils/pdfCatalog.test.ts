import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { amount, buildCatalogHtml, catalogItems, isOwned, isPhysicalCopy, totalsByCurrency } from './pdfCatalog'

const items = [
  { id: '1', categoryId: 'libros', title: 'Dune', bookFormat: 'hardcover', purchases: [{ id: 'p', date: '2024-01-05', price: '1.299,50', currency: 'ars', createdAt: 0 }] },
  { id: '2', categoryId: 'libros', title: 'Kindle book', bookFormat: 'ebook' },
  { id: '3', categoryId: 'manga', title: 'Berserk <1>', mediaOwnership: 'digital', purchases: [{ id: 'q', price: '$12.5', currency: 'USD', createdAt: 0 }] },
  { id: '4', categoryId: 'musica', title: 'Vinyl', vinylCondition: 'near_mint', purchases: [{ id: 'r', price: '30', currency: 'usd', createdAt: 0 }] },
  { id: '5', categoryId: 'peliculas', title: 'Watched once' },
] as unknown as Item[]

describe('pdf catalog', () => {
  it('reads prices typed any way', () => {
    expect(amount('1.299,50')).toBe(1299.5)
    expect(amount('1,299.50')).toBe(1299.5)
    expect(amount('1,299')).toBe(1299)
    expect(amount('$12.5')).toBe(12.5)
    expect(amount('free')).toBe(0)
  })

  it('tells physical copies from owned and from everything', () => {
    expect(items.filter(isPhysicalCopy).map((i) => i.id)).toEqual(['1', '4'])
    expect(items.filter(isOwned).map((i) => i.id)).toEqual(['1', '3', '4'])
    expect(catalogItems(items, 'all')).toHaveLength(5)
  })

  it('adds up what was paid per currency', () => {
    expect([...totalsByCurrency(items)]).toEqual([['ARS', 1299.5], ['USD', 42.5]])
  })

  it('builds a printable document with sections and totals', () => {
    const html = buildCatalogHtml(catalogItems(items, 'owned'), { title: 'My <stuff>', layout: 'inventory', scopeLabel: 'All', now: new Date(2026, 0, 1) })
    expect(html).toContain('<title>My &lt;stuff&gt;</title>')
    expect(html).toContain('Berserk &lt;1&gt;')
    expect(html).not.toContain('Watched once')
    expect(html.match(/<section>/g)).toHaveLength(3)
    expect(html).toContain('class="totals"')
    expect(buildCatalogHtml(items, { title: 'x', layout: 'gallery', scopeLabel: '' })).toContain('class="grid"')
  })
})
