import { describe, expect, it } from 'vitest'
import { layoutForLibrary, sortForLibrary } from './libraryDefaults'

describe('per-library sort and view', () => {
  const settings = {
    defaultLayout: 'grid' as const,
    rememberCategorySort: true,
    categorySortModes: { musica: 'artist' },
    libraryDefaults: { videojuegos: { sort: 'time' as const, layout: 'kanban' as const }, musica: { sort: 'alpha' as const } },
  }

  it('opens with the sort you left, else the library default, else most recent', () => {
    expect(sortForLibrary(settings, 'musica')).toBe('artist')
    expect(sortForLibrary(settings, 'videojuegos')).toBe('time')
    expect(sortForLibrary(settings, 'libros')).toBe('recent')
    expect(sortForLibrary({ ...settings, rememberCategorySort: false }, 'musica')).toBe('alpha')
  })

  it('uses a library view, and leaves it behind when moving on', () => {
    expect(layoutForLibrary(settings, 'videojuegos', 'list', 'libros')).toBe('kanban')
    expect(layoutForLibrary(settings, 'libros', 'kanban', 'videojuegos')).toBe('grid')
    expect(layoutForLibrary(settings, 'libros', 'list', 'musica')).toBe('list')
  })
})
