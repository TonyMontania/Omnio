// Your own statuses per library ("Replaying", "Waiting for the sequel",
// "On the shelf"). Each one counts as one of the library's own statuses,
// so stats, Kanban, progress and the other trackers keep working; cards,
// detail pages and the status tabs show your name instead. A status set
// some other way (Kanban, bulk edit) simply wins: the custom one only
// shows while the item is still on the status it counts as.

import { createContext, useContext } from 'react'
import type { AnyItem } from '../types'
import { getUniversalStatusOptions, getUniversalStatusValue } from '../utils/statusUniversal'

export interface CustomStatus {
  id: string
  name: string
  /** The library status it counts as (gameStatus, watchStatus, …). */
  base: string
}

export type CustomStatusMap = Partial<Record<string, CustomStatus[]>>

/** Libraries whose status is a list to choose from (movies and music only have watched / listened). */
export const supportsCustomStatuses = (categoryId: string) => categoryId !== 'peliculas' && categoryId !== 'musica' && getUniversalStatusOptions(categoryId).length > 0

/** The custom status the item shows, if it has one that still matches its status. */
export function activeCustomStatus(item: Pick<AnyItem, 'categoryId' | 'customStatus'> & Partial<AnyItem>, map: CustomStatusMap): CustomStatus | undefined {
  if (!item.customStatus) return undefined
  const own = map[item.categoryId]?.find((c) => c.id === item.customStatus)
  return own && own.base === getUniversalStatusValue(item as AnyItem) ? own : undefined
}

/** Clean list for saving: trimmed names, none empty, bases the library has. */
export function tidyCustomStatuses(categoryId: string, list: CustomStatus[]): CustomStatus[] {
  const bases = new Set(getUniversalStatusOptions(categoryId).map((o) => o.value))
  return list
    .map((c) => ({ ...c, name: c.name.replace(/\s+/g, ' ').trim() }))
    .filter((c) => c.name && bases.has(c.base))
}

export const CustomStatusContext = createContext<CustomStatusMap>({})

/** The custom status name an item shows, or undefined. */
export function useCustomStatusName(): (item: AnyItem) => string | undefined {
  const map = useContext(CustomStatusContext)
  return (item) => activeCustomStatus(item, map)?.name
}

/** What the editor's status picker needs: this library's statuses and the item's current pick. */
export interface EditorCustomStatus {
  list: CustomStatus[]
  value: string
  set: (id: string) => void
}
export const EditorCustomStatusContext = createContext<EditorCustomStatus>({ list: [], value: '', set: () => {} })
