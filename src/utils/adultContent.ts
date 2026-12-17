import type { AnyItem } from '../types'

const ADULT_RATINGS = new Set(['nc-17', 'x', 'xxx', 'r18', 'r-18', 'r18+', '18', '18+', 'ao', 'adults only', 'tv-ma 18', 'r21'])

export function isAdultItem(item?: Partial<AnyItem> | null): boolean {
  if (!item) return false
  if (item.nsfw || item.ageRating === 'ao') return true
  const rating = item.contentRating?.trim().toLowerCase()
  return !!rating && ADULT_RATINGS.has(rating)
}

export const adultCover = (item?: Partial<AnyItem> | null): { 'data-adult'?: '' } => (isAdultItem(item) ? { 'data-adult': '' } : {})
