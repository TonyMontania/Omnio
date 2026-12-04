// Adult content, for "Blur adult covers": an item marked 18+, rated
// Adults Only, or with an adults-only film or TV rating. Images of these
// carry `data-adult`; the app root carries `data-blur-adult` while the
// setting is on, and the stylesheet blurs the pair.

import type { AnyItem } from '../types'

const ADULT_RATINGS = new Set(['nc-17', 'x', 'xxx', 'r18', 'r-18', 'r18+', '18', '18+', 'ao', 'adults only', 'tv-ma 18', 'r21'])

export function isAdultItem(item?: Partial<AnyItem> | null): boolean {
  if (!item) return false
  if (item.nsfw || item.ageRating === 'ao') return true
  const rating = item.contentRating?.trim().toLowerCase()
  return !!rating && ADULT_RATINGS.has(rating)
}

/** Spread onto an <img> (or its frame) showing the item's cover or banner. */
export const adultCover = (item?: Partial<AnyItem> | null): { 'data-adult'?: '' } => (isAdultItem(item) ? { 'data-adult': '' } : {})
