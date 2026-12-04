import { describe, expect, it } from 'vitest'
import { notesToTable, parseFrontmatter, parseNote } from './markdownNotes'
import type { Item } from '../types'
import { buildMarkdownVault } from './markdownVault'

describe('markdown notes', () => {
  it('reads Obsidian properties', () => {
    expect(parseFrontmatter([
      'title: "Dune: \\"One\\""',
      'rating: 4.5',
      'tags: [sci-fi, classic]',
      'people:',
      '  - "Frank Herbert"',
      '  - [[Brian Herbert|Brian]]',
      'saga: \'It\'\'s Dune\'',
    ].join('\n'))).toEqual({ title: 'Dune: "One"', rating: '4.5', tags: 'sci-fi, classic', people: 'Frank Herbert, Brian', saga: "It's Dune" })
  })

  it('takes the title from properties, then the heading, then the file name', () => {
    const note = parseNote({ name: 'x.md', text: '---\nstatus: Reading\n---\n\n# Heading title\n\n![cover](../assets/a.jpg)\n\n## Review\n\nGreat [[Other note|book]].\n' })
    expect(note).toEqual({ title: 'Heading title', status: 'Reading', 'Note text': '## Review\n\nGreat book.' })
    expect(parseNote({ name: 'Hades 0123456789abcdef0123456789abcdef.md', text: 'Just text' }).title).toBe('Hades')
  })

  it('reads Notion pages', () => {
    expect(parseNote({ name: 'Elden Ring 0123456789abcdef0123456789abcdef.md', text: '# Elden Ring\n\nStatus: Playing\nPlatform: PS5, PC\nScore: 5\n\nLoved the open world.' }))
      .toEqual({ title: 'Elden Ring', Status: 'Playing', Platform: 'PS5, PC', Score: '5', 'Note text': 'Loved the open world.' })
  })

  it('builds one table from many notes', () => {
    const table = notesToTable([
      { name: 'a.md', text: '---\nrating: 4\n---\nBody A' },
      { name: 'b.md', text: '---\nstatus: Done\n---\n' },
    ])
    expect(table.headers).toEqual(['title', 'rating', 'status', 'Note text'])
    expect(table.rows).toEqual([['a', '4', '', 'Body A'], ['b', '', 'Done', '']])
  })

  it('joins columns that differ only in case', () => {
    const table = notesToTable([
      { name: 'a.md', text: '---\nstatus: Done\n---\n' },
      { name: 'b.md', text: '# B\n\nStatus: Playing\n' },
    ])
    expect(table.headers).toEqual(['title', 'status'])
    expect(table.rows).toEqual([['a', 'Done'], ['B', 'Playing']])
  })

  it('reads back an Omnio vault, without its index note', () => {
    const items = [{ id: '1', categoryId: 'libros', title: 'Dune', rating: 4, finishedAt: '2024-05-04', createdAt: 0 }] as unknown as Item[]
    const files = buildMarkdownVault(items, 'My Library')
    const table = notesToTable(Object.entries(files).map(([name, text]) => ({ name, text })))
    expect(table.rows).toHaveLength(1)
    const row = Object.fromEntries(table.headers.map((h, i) => [h, table.rows[0][i]]))
    expect(row).toMatchObject({ title: 'Dune', rating: '4', finished: '2024-05-04' })
    expect(row.library).toBeTruthy()
  })
})
