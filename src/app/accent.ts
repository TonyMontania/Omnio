// A custom accent colour picked in Settings → Appearance: the same three
// variables every preset sets in tokens.css, worked out from one colour.

import type { CSSProperties } from 'react'

export const DEFAULT_CUSTOM_ACCENT = '#c9a227'

function rgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const toHex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

export function customAccentVars(hex: string | undefined): CSSProperties {
  const c = rgb(hex ?? '')
  if (!c) return {}
  const hover = c.map((v) => v + (255 - v) * 0.18)
  return {
    '--accent': toHex(c),
    '--accent-hover': toHex(hover),
    '--accent-soft': `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0.14)`,
  } as CSSProperties
}

function luminance([r, g, b]: number[]): number {
  const lin = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** Buttons print dark text on the accent; true when that text would be hard to read. */
export function accentTooDark(hex: string | undefined): boolean {
  const c = rgb(hex ?? '')
  if (!c) return false
  const text = luminance([26, 20, 8])
  return (luminance(c) + 0.05) / (text + 0.05) < 4.5
}
