// Grid card size: the narrowest a cover column may get, in pixels. The
// grid fits as many columns of at least this width as the window allows.
// Older settings stored one of four steps (cardZoom); they map onto it.

import type { CSSProperties } from 'react'
import type { Settings } from './settings'

export const CARD_SIZE_MIN = 100
export const CARD_SIZE_MAX = 320
const LEGACY = { sm: 110, md: 150, lg: 200, xl: 260 } as const

export function cardSizeOf(settings: Pick<Settings, 'cardSize' | 'cardZoom'>): number {
  const px = settings.cardSize ?? LEGACY[settings.cardZoom ?? 'md']
  return Math.min(CARD_SIZE_MAX, Math.max(CARD_SIZE_MIN, Math.round(px)))
}

/** The nearest of the four steps, for layouts that only know those (Home's library tiles). */
export function cardZoomStep(px: number): 'sm' | 'md' | 'lg' | 'xl' {
  return px < 130 ? 'sm' : px < 180 ? 'md' : px < 230 ? 'lg' : 'xl'
}

/** Custom properties the grid reads: column width and a gap that grows with it. */
export function cardSizeStyle(px: number): CSSProperties {
  const gap = Math.round(Math.min(30, Math.max(12, 6 + px * 0.1)))
  return { '--card-min': `${px}px`, '--card-gap': `${gap}px` } as CSSProperties
}
