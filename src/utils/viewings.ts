// Labels and summaries for a movie's viewing log.

import type { MovieFormat, MovieViewing, ScreenFormat } from '../types/entities'
import { tk } from '../i18n'

export const FORMAT_OPTIONS: { value: MovieFormat; label: string }[] = [
  { value: 'theater', label: tk('Theater / cinema') },
  { value: 'streaming', label: tk('Streaming') },
  { value: 'bluray', label: tk('Blu-ray') },
  { value: 'dvd', label: tk('DVD') },
  { value: 'download', label: tk('Download') },
  { value: 'other', label: tk('Other') },
]

export const SCREEN_OPTIONS: { value: ScreenFormat; label: string }[] = [
  { value: 'standard', label: tk('Standard') },
  { value: 'imax', label: 'IMAX' },
  { value: '3d', label: '3D' },
  { value: 'imax-3d', label: 'IMAX 3D' },
  { value: 'dolby', label: 'Dolby Cinema' },
  { value: '4dx', label: '4DX' },
  { value: 'screenx', label: 'ScreenX' },
  { value: '70mm', label: '70mm' },
  { value: 'other', label: tk('Other screen') },
]

const NAMES = new Set(['IMAX', '3D', 'IMAX 3D', 'Dolby Cinema', '4DX', 'ScreenX', '70mm'])

/** "Theater / cinema · IMAX · Cinema City · Seat H12 · $12", translated. */
export function viewingSummary(v: MovieViewing, translate: (s: string) => string): string {
  const label = <V extends string>(list: { value: V; label: string }[], value?: V) => {
    const l = list.find((o) => o.value === value)?.label
    return l ? (NAMES.has(l) ? l : translate(l)) : undefined
  }
  const theater = v.format === 'theater'
  return [
    label(FORMAT_OPTIONS, v.format),
    theater ? label(SCREEN_OPTIONS, v.screen) : undefined,
    v.location,
    theater && v.seat ? translate('Seat {seat}').replace('{seat}', v.seat) : undefined,
    theater ? v.price : undefined,
  ].filter(Boolean).join(' · ')
}
