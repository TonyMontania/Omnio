import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { findPatchConflicts, withoutKept } from './patchConflicts'

const game = (fields: Record<string, unknown>) => ({ id: 'g', categoryId: 'videojuegos', title: 'Hades', ...fields }) as unknown as AnyItem

describe('findPatchConflicts', () => {
  it('only asks about fields that already hold a different value', () => {
    const current = game({ devs: ['Supergiant'], publishers: [], description: 'Mine', franchise: 'Hades' })
    const patch = { devs: ['Supergiant Games'], publishers: ['Supergiant'], description: 'Theirs', franchise: 'Hades', gameSource: 'steam' } as unknown as Partial<AnyItem>
    const keys = findPatchConflicts(patch, current, 'videojuegos').map((c) => c.key)
    expect(keys).toEqual(['devs', 'description'])
  })

  it('compares a generic description with the library-specific field', () => {
    const current = { id: 'a', categoryId: 'anime', title: 'X', animeDescription: 'Mine' } as unknown as AnyItem
    expect(findPatchConflicts({ description: 'Theirs' } as Partial<AnyItem>, current, 'anime')).toHaveLength(1)
    expect(findPatchConflicts({ description: 'Mine ' } as Partial<AnyItem>, current, 'anime')).toHaveLength(0)
  })

  it('drops the fields the user kept', () => {
    const patch = { devs: ['A'], title: 'B' } as Partial<AnyItem>
    expect(withoutKept(patch, new Set(['devs']))).toEqual({ title: 'B' })
  })
})
