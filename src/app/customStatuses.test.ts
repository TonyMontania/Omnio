import { describe, expect, it } from 'vitest'
import type { AnyItem } from '../types'
import { activeCustomStatus, supportsCustomStatuses, tidyCustomStatuses, type CustomStatusMap } from './customStatuses'

const map: CustomStatusMap = {
  videojuegos: [{ id: 'r', name: 'Replaying', base: 'playing' }, { id: 'w', name: 'Waiting for DLC', base: 'played' }],
}
const game = (patch: Partial<AnyItem>) => ({ id: '1', categoryId: 'videojuegos', title: 'Hades', createdAt: 0, ...patch }) as AnyItem

describe('custom statuses', () => {
  it('shows while the item is on the status it counts as', () => {
    expect(activeCustomStatus(game({ gameStatus: 'playing', customStatus: 'r' }), map)?.name).toBe('Replaying')
    expect(activeCustomStatus(game({ gameStatus: 'completed', customStatus: 'r' }), map)).toBeUndefined()
    expect(activeCustomStatus(game({ gameStatus: 'playing', customStatus: 'gone' }), map)).toBeUndefined()
    expect(activeCustomStatus(game({ gameStatus: 'playing' }), map)).toBeUndefined()
  })

  it('cleans the list before saving', () => {
    expect(tidyCustomStatuses('videojuegos', [
      { id: 'a', name: '  On   the shelf ', base: 'backlog' },
      { id: 'b', name: '   ', base: 'backlog' },
      { id: 'c', name: 'Ghost', base: 'not-a-status' },
    ])).toEqual([{ id: 'a', name: 'On the shelf', base: 'backlog' }])
  })

  it('is offered where a library has a status list', () => {
    expect(supportsCustomStatuses('videojuegos')).toBe(true)
    expect(supportsCustomStatuses('libros')).toBe(true)
    expect(supportsCustomStatuses('peliculas')).toBe(false)
    expect(supportsCustomStatuses('musica')).toBe(false)
  })
})
