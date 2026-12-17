import type { AnyItem } from './entities'
import { getUniversalStatusValue } from '../utils/statusUniversal'

export type SmartListRule =
  | { kind: 'favorite'; value: boolean }
  | { kind: 'minRating'; value: number }
  | { kind: 'maxRating'; value: number }
  | { kind: 'hasTag'; value: string }
  | { kind: 'status'; values: string[] }
  | { kind: 'yearMin'; value: number }
  | { kind: 'yearMax'; value: number }
  | { kind: 'hasReview'; value: boolean }
  | { kind: 'hasCover'; value: boolean }
  | { kind: 'consumed'; value: boolean }

export interface SmartList {
  id: string
  name: string
  categoryId: string
  rules: SmartListRule[]
  mode?: 'and' | 'or'
  createdAt: number
  updatedAt?: number
}

export function matchesSmartList(item: AnyItem, list: SmartList): boolean {
  if (list.categoryId !== 'all' && item.categoryId !== list.categoryId) return false
  if (list.rules.length === 0) return true
  if ((list.mode ?? 'and') === 'or') {
    for (const r of list.rules) {
      if (matchesRule(item, r)) return true
    }
    return false
  }
  for (const r of list.rules) {
    if (!matchesRule(item, r)) return false
  }
  return true
}

function matchesRule(item: AnyItem, rule: SmartListRule): boolean {
  switch (rule.kind) {
    case 'favorite':
      return !!item.favorite === rule.value
    case 'minRating':
      return (item.rating ?? 0) >= rule.value
    case 'maxRating':
      return (item.rating ?? 0) <= rule.value
    case 'hasTag':
      return !!item.tags?.includes(rule.value)
    case 'status':
      if (rule.values.length === 0) return true
      return rule.values.includes(getUniversalStatusValue(item))
    case 'yearMin': {
      const y = pickYear(item)
      return y !== null && y >= rule.value
    }
    case 'yearMax': {
      const y = pickYear(item)
      return y !== null && y <= rule.value
    }
    case 'hasReview': {
      const r = item.gameReview || item.seriesReview || item.bookReview || item.vnReview || item.notes || ''
      return (r.trim().length > 0) === rule.value
    }
    case 'hasCover':
      return !!item.cover === rule.value
    case 'consumed':
      return !!item.consumed === rule.value
  }
}

function pickYear(it: AnyItem): number | null {
  const raw = it.releaseYear
    || it.seasonYear
    || it.startYear
    || (it.airedFrom ? it.airedFrom.slice(0, 4) : '')
    || (it.releaseDate ? it.releaseDate.slice(0, 4) : '')
    || ''
  const n = parseInt(String(raw), 10)
  if (isNaN(n) || n < 1000 || n > 3000) return null
  return n
}
