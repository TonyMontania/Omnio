// How each library shows and takes ratings. Ratings are always stored
// from 0 to 5 (so sorting, stats and exports don't change); a library can
// show them as 5 stars with halves (the default), 5 whole stars, 1 to 10
// or 1 to 100.

import { createContext, useContext } from 'react'
import { t } from '../i18n'

export type RatingScale = 'half' | 'whole' | 'ten' | 'hundred'

export const RATING_SCALES: { value: RatingScale; label: string }[] = [
  { value: 'half', label: '5 stars with halves' },
  { value: 'whole', label: '5 whole stars' },
  { value: 'ten', label: '1 to 10' },
  { value: 'hundred', label: '1 to 100' },
]

const round1 = (n: number) => Math.round(n * 10) / 10

/** A stored 0–5 rating as the number the scale shows. */
export function toScale(value: number, scale: RatingScale): number {
  if (scale === 'ten') return round1(value * 2)
  if (scale === 'hundred') return Math.round(value * 20)
  return value
}

/** A number typed or picked on the scale, back to the stored 0–5. */
export function fromScale(n: number, scale: RatingScale): number {
  const v = scale === 'ten' ? n / 2 : scale === 'hundred' ? n / 20 : n
  return Math.min(5, Math.max(0, Math.round(v * 100) / 100))
}

/** The rating as it reads on cards and detail pages: "★ 4.5", "9/10", "90/100". */
export function ratingText(value: number, scale: RatingScale = 'half'): string {
  if (scale === 'ten') return t('{n}/10', { n: toScale(value, scale) })
  if (scale === 'hundred') return t('{n}/100', { n: toScale(value, scale) })
  return `★ ${value}`
}

/** The stored values a picker offers, or null when the scale is typed in. */
export function pickerSteps(scale: RatingScale): number[] | null {
  if (scale === 'hundred') return null
  if (scale === 'whole') return [1, 2, 3, 4, 5]
  return Array.from({ length: 10 }, (_, i) => (i + 1) * 0.5)
}

/** Each library's scale; libraries left out use 5 stars with halves. */
export const RatingScaleContext = createContext<Partial<Record<string, RatingScale>>>({})
/** The library of the item open in the editor, so its rating picker uses that scale. */
export const EditorLibraryContext = createContext<string | null>(null)

export function useRatingScale(categoryId?: string | null): RatingScale {
  const scales = useContext(RatingScaleContext)
  return (categoryId && scales[categoryId]) || 'half'
}

/** ratingText with each library's own scale. */
export function useRatingText(): (value: number, categoryId?: string) => string {
  const scales = useContext(RatingScaleContext)
  return (value, categoryId) => ratingText(value, (categoryId && scales[categoryId]) || 'half')
}
