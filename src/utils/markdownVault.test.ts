import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { buildMarkdownVault, safeName } from './markdownVault'

const items = [
  { id: 'a', categoryId: 'libros', title: 'Dune: Part "One"', releaseYear: '1965', authors: ['Frank Herbert'], bookStatus: 'completed', rating: 4.5, finishedAt: '2024-05-04T10:00:00Z', tags: ['sci fi', 'classic!'], cover: 'omnio-asset://covers/dune cover.jpg', bookReview: 'Spice.', relatedItems: [{ itemId: 'b', relation: 'sequel' }], createdAt: 0 },
  { id: 'b', categoryId: 'libros', title: 'Dune Messiah', createdAt: 0 },
  { id: 'c', categoryId: 'libros', title: 'Dune Messiah', createdAt: 0 },
] as unknown as Item[]

describe('markdown vault', () => {
  it('makes names every system accepts', () => {
    expect(safeName('a/b: c?')).toBe('a b c')
    expect(safeName('Done...')).toBe('Done')
    expect(safeName('CON')).toBe('CON_')
    expect(safeName('???')).toBe('Untitled')
  })

  it('writes one note per item in a folder per library', () => {
    const files = buildMarkdownVault(items, 'My Library')
    const paths = Object.keys(files)
    const folder = paths[0].split('/')[0]
    expect(paths).toEqual([`${folder}/Dune Part One (1965).md`, `${folder}/Dune Messiah.md`, `${folder}/Dune Messiah 2.md`, 'My Library.md'])
    const dune = files[paths[0]]
    expect(dune).toMatch(/^---\ntitle: "Dune: Part \\"One\\""\n/)
    expect(dune).toContain('rating: 4.5')
    expect(dune).toContain('finished: 2024-05-04')
    expect(dune).toContain('people:\n  - "Frank Herbert"')
    expect(dune).toContain('tags:\n  - "sci-fi"\n  - "classic"')
    expect(dune).toContain('cover: "../assets/covers/dune%20cover.jpg"')
    expect(dune).toContain('## Review\n\nSpice.')
    expect(dune).toContain(`[[${folder}/Dune Messiah|Dune Messiah]]`)
    expect(files['My Library.md']).toContain(': 3')
  })
})
