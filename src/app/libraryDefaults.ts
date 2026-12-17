import type { Layout, SortBy } from './library'
import type { Settings } from './settings'
import type { RatingScale } from './ratingScale'

export interface LibraryDefaults { sort?: SortBy; layout?: Layout; rating?: RatingScale }

export function sortForLibrary(settings: Pick<Settings, 'rememberCategorySort' | 'categorySortModes' | 'libraryDefaults'>, id: string): SortBy {
  const remembered = settings.rememberCategorySort ? settings.categorySortModes?.[id] as SortBy | undefined : undefined
  return remembered ?? settings.libraryDefaults?.[id]?.sort ?? 'recent'
}

export function layoutForLibrary(settings: Pick<Settings, 'defaultLayout' | 'libraryDefaults'>, id: string, current: Layout, from?: string): Layout {
  const own = settings.libraryDefaults?.[id]?.layout
  if (own) return own
  if (from && from !== id && settings.libraryDefaults?.[from]?.layout) return settings.defaultLayout
  return current
}
