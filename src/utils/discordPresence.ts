// What Discord shows on the profile while Omnio is open. Two levels:
// 'playing' only shows a game while its linked executable runs; 'all'
// also shows the title open in Omnio, or the library being browsed.
// Titles marked adult are never shown, only their library.

import type { AnyItem } from '../types'
import { CATEGORIES } from '../categories'
import { isAdultItem } from './adultContent'
import { t } from '../i18n'

export type PresenceMode = 'off' | 'playing' | 'all'

export interface PresenceInput {
  mode: PresenceMode
  /** A linked game that is running, and since when (ms). */
  running?: { item: AnyItem; since: number } | null
  /** The title open in Omnio. */
  viewing?: AnyItem | null
  /** The library on screen, or null on Home and other views. */
  library?: string | null
  /** When Omnio opened (ms). */
  openedAt: number
}

export interface Activity {
  details: string
  state?: string
  timestamps?: { start: number }
  assets: { large_image: string; large_text: string }
}

const clip = (s: string) => (s.length > 128 ? `${s.slice(0, 127)}…` : s.length < 2 ? `${s}  ` : s)
const libraryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? ''

export function presenceActivity(p: PresenceInput): Activity | null {
  if (p.mode === 'off') return null
  const assets = { large_image: 'omnio', large_text: 'Omnio' }
  if (p.running) {
    const { item, since } = p.running
    const hidden = isAdultItem(item)
    return {
      details: clip(hidden ? t('Playing a game') : t('Playing {title}', { title: item.title })),
      state: hidden ? undefined : clip(t('Play time counted by Omnio')),
      timestamps: { start: Math.floor(since / 1000) },
      assets,
    }
  }
  if (p.mode !== 'all') return null
  if (p.viewing) {
    const lib = libraryName(p.viewing.categoryId)
    return isAdultItem(p.viewing)
      ? { details: clip(t('Browsing {library}', { library: lib })), timestamps: { start: Math.floor(p.openedAt / 1000) }, assets }
      : { details: clip(p.viewing.title), state: clip(lib), timestamps: { start: Math.floor(p.openedAt / 1000) }, assets }
  }
  return {
    details: clip(p.library ? t('Browsing {library}', { library: libraryName(p.library) }) : t('Looking through the library')),
    timestamps: { start: Math.floor(p.openedAt / 1000) },
    assets,
  }
}
