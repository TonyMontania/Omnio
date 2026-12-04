// The sort and view a library opens with, and its rating scale. Each library can set its own;
// a sort you change by hand is remembered over it when "Remember sort per
// library" is on.

import type { Layout, SortBy } from './library'
import type { Settings } from './settings'
import type { RatingScale } from './ratingScale'

export interface LibraryDefaults { sort?: SortBy; layout?: Layout; rating?: RatingScale }

export function sortForLibrary(settings: Pick<Settings, 'rememberCategorySort' | 'categorySortModes' | 'libraryDefaults'>, id: string): SortBy {
  const remembered = settings.rememberCategorySort ? settings.categorySortModes?.[id] as SortBy | undefined : undefined
  return remembered ?? settings.libraryDefaults?.[id]?.sort ?? 'recent'
}

/**
 * The view when opening library `id`. A library without its own keeps the
 * view you were using, unless you're leaving one that has its own: then
 * it goes back to the general default view.
 */
export function layoutForLibrary(settings: Pick<Settings, 'defaultLayout' | 'libraryDefaults'>, id: string, current: Layout, from?: string): Layout {
  const own = settings.libraryDefaults?.[id]?.layout
  if (own) return own
  if (from && from !== id && settings.libraryDefaults?.[from]?.layout) return settings.defaultLayout
  return current
}
