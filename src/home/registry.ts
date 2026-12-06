// Home widget registry. Each widget declares its id, display name,
// available sizes, default size, and a `render(ctx)` that returns the
// JSX. The board reads the user's saved layout (or the default one) and
// renders whichever widgets are enabled.
//
// The context carries every callback and slice a widget might need — so
// widgets themselves stay pure functions of props, easy to unit-test.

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
  // Quick-add creates a minimal stub item (title + category) — the
  // widget uses it to skip the full Add panel for fast entry. App.tsx
  // wires this to a lightweight `setItems` push.
  onQuickAdd?: (categoryId: CategoryId, title: string) => void
  priceSettings?: { itadApiKey?: string; priceCountry?: string }
  /** Saves a change to an item from a widget (marking the next episode watched). */
  onPatchItem?: (item: Item, patch: Partial<Item>, message: string) => void
}

export interface HomeWidget {
  id: string
  label: string
  description: string
  defaultSize: WidgetSize
  sizesSupported: readonly WidgetSize[]
  // Widgets built from library items can be narrowed to some libraries
  // from the board's edit mode. Off for widgets fed by other data.
  libraryFilter?: boolean
  render: (ctx: HomeContext, size: WidgetSize) => ReactElement | null
}

// The saved layout entry. Users edit these via the board's "Edit
// layout" mode; App.tsx persists the resulting array on
// Settings.homeWidgets.
export interface HomeWidgetSlot {
  id: string
  size: WidgetSize
  // Library ids this widget is limited to. Missing or empty = all.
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

// Default layout for users who never touched Edit mode. Mirrors what
// the old Home dashboard showed, in the same order: library portals
// first, then Currently, then Upcoming.
// Libraries no longer show up here — the persistent sidebar lists them.
// Home is now pure content: what you're doing, what's coming, what you
// loved recently.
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

export function _clearHomeRegistryForTests(): void {
  registry.clear()
}
