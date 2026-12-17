import type { ReactElement } from 'react'
import type { Item } from '../types'
import type { ArcadeGame } from '../types/arcade'
import type { GachaGame } from '../types/gacha'
import type { CategoryId } from '../types/items'

export type WidgetSize = 'small' | 'medium' | 'large'

export interface HomeContext {
  items: Item[]
  arcadeGames: ArcadeGame[]
  gachaGames?: GachaGame[]
  enabledCategories: readonly string[]
  onOpenItem: (item: Item) => void
  onOpenCategory: (categoryId: CategoryId) => void
  onOpenCalendar: () => void
  onOpenStats: () => void
  onOpenArcade: () => void
  onOpenGacha?: () => void
  onQuickAdd?: (categoryId: CategoryId, title: string) => void
  priceSettings?: { itadApiKey?: string; priceCountry?: string }
  onPatchItem?: (item: Item, patch: Partial<Item>, message: string) => void
}

export interface HomeWidget {
  id: string
  label: string
  description: string
  defaultSize: WidgetSize
  sizesSupported: readonly WidgetSize[]
  libraryFilter?: boolean
  render: (ctx: HomeContext, size: WidgetSize) => ReactElement | null
}

export interface HomeWidgetSlot {
  id: string
  size: WidgetSize
  categories?: string[]
}

const registry = new Map<string, HomeWidget>()

export function registerHomeWidget(widget: HomeWidget): void {
  registry.set(widget.id, widget)
}

export function getHomeWidget(id: string): HomeWidget | undefined {
  return registry.get(id)
}

export function listHomeWidgets(): HomeWidget[] {
  return Array.from(registry.values())
}

export const DEFAULT_HOME_LAYOUT: readonly HomeWidgetSlot[] = [
  { id: 'big-numbers',        size: 'large' },
  { id: 'currently',          size: 'large' },
  { id: 'continue-watching',  size: 'large' },
  { id: 'recently-added',     size: 'large' },
  { id: 'weekly-airing',      size: 'large' },
  { id: 'cover-carousel',     size: 'large' },
  { id: 'upcoming-week',      size: 'medium' },
  { id: 'pick-from-backlog',  size: 'medium' },
  { id: 'finished-this-week', size: 'medium' },
  { id: 'top-of-year',        size: 'large' },
  { id: 'recently-rated',     size: 'large' },
  { id: 'rating-spread',      size: 'medium' },
  { id: 'genre-spotlight',    size: 'medium' },
  { id: 'on-this-day',        size: 'medium' },
  { id: 'random-favorites',   size: 'medium' },
]
