import { createContext, useContext } from 'react'
import type { AnyItem } from '../types'
import { getUniversalStatusOptions, getUniversalStatusValue } from '../utils/statusUniversal'

export interface CustomStatus {
  id: string
  name: string
  base: string
}

export type CustomStatusMap = Partial<Record<string, CustomStatus[]>>

export const supportsCustomStatuses = (categoryId: string) => categoryId !== 'peliculas' && categoryId !== 'musica' && getUniversalStatusOptions(categoryId).length > 0

export function activeCustomStatus(item: Pick<AnyItem, 'categoryId' | 'customStatus'> & Partial<AnyItem>, map: CustomStatusMap): CustomStatus | undefined {
  if (!item.customStatus) return undefined
  const own = map[item.categoryId]?.find((c) => c.id === item.customStatus)
  return own && own.base === getUniversalStatusValue(item as AnyItem) ? own : undefined
}

export function tidyCustomStatuses(categoryId: string, list: CustomStatus[]): CustomStatus[] {
  const bases = new Set(getUniversalStatusOptions(categoryId).map((o) => o.value))
  return list
    .map((c) => ({ ...c, name: c.name.replace(/\s+/g, ' ').trim() }))
    .filter((c) => c.name && bases.has(c.base))
}

export const CustomStatusContext = createContext<CustomStatusMap>({})

export function useCustomStatusName(): (item: AnyItem) => string | undefined {
  const map = useContext(CustomStatusContext)
  return (item) => activeCustomStatus(item, map)?.name
}

export interface EditorCustomStatus {
  list: CustomStatus[]
  value: string
  set: (id: string) => void
}
export const EditorCustomStatusContext = createContext<EditorCustomStatus>({ list: [], value: '', set: () => {} })
