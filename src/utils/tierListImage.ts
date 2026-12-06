// A tier list drawn as a PNG: a title, then each row with its coloured
// label and the covers placed in it, wrapping when a row is long.

import type { Item } from '../types'
import type { TierList } from '../types/tierLists'
import { cover, FONT, rounded, wrapLines, type Images, type ShareTheme } from './shareImage'

const W = 1200
const PAD = 40
const HEAD = 130
const LABEL_W = 130
const CELL_W = 80
const CELL_H = 120
const GAP = 6
const FOOT = 60

/** How many covers fit on one line of a row. */
export const perLine = Math.floor((W - PAD * 2 - LABEL_W - GAP) / (CELL_W + GAP))

/** The height of a row holding n covers (at least one line). */
export const rowHeight = (n: number) => Math.max(1, Math.ceil(n / perLine)) * (CELL_H + GAP) + GAP

/** Dark text on light row colours, light text on dark ones. */
function inkOn(hex: string): string {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return '#111'
  const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16))
  return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? '#111' : '#fff'
}

export function drawTierList(canvas: HTMLCanvasElement, list: TierList, subtitle: string, itemsById: Map<string, Item>, images: Images, theme: ShareTheme): void {
  const rows = list.tiers.map((tier) => ({ tier, items: (list.rows[tier.id] ?? []).map((id) => itemsById.get(id)).filter((i): i is Item => !!i) }))
  const height = HEAD + rows.reduce((h, r) => h + rowHeight(r.items.length) + 4, 0) + FOOT
  canvas.width = W
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  const ink = theme.dark ? '#f2f2f5' : '#1d1d22'
  const soft = theme.dark ? '#a0a0ad' : '#6b6b76'
  const lane = theme.dark ? '#1f2028' : '#efeff4'
  ctx.fillStyle = theme.dark ? '#16171d' : '#fbfbfd'
  ctx.fillRect(0, 0, W, height)

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = ink
  ctx.font = `700 48px ${FONT}`
  ctx.fillText(wrapLines((s) => ctx.measureText(s).width, list.name, W - PAD * 2, 1)[0] ?? '', PAD, 80)
  ctx.fillStyle = soft
  ctx.font = `400 24px ${FONT}`
  ctx.fillText(subtitle, PAD, 114)

  let y = HEAD
  for (const { tier, items } of rows) {
    const h = rowHeight(items.length)
    ctx.fillStyle = lane
    rounded(ctx, PAD, y, W - PAD * 2, h, 8)
    ctx.fill()
    ctx.save()
    rounded(ctx, PAD, y, LABEL_W, h, 8)
    ctx.clip()
    ctx.fillStyle = tier.color
    ctx.fillRect(PAD, y, LABEL_W, h)
    ctx.restore()
    ctx.fillStyle = inkOn(tier.color)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const size = tier.label.length <= 2 ? 44 : tier.label.length <= 6 ? 24 : 18
    ctx.font = `700 ${size}px ${FONT}`
    const lines = wrapLines((s) => ctx.measureText(s).width, tier.label, LABEL_W - 16, 3)
    lines.forEach((line, i) => ctx.fillText(line, PAD + LABEL_W / 2, y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.1))
    items.forEach((it, i) => {
      const cx = PAD + LABEL_W + GAP + (i % perLine) * (CELL_W + GAP)
      const cy = y + GAP + Math.floor(i / perLine) * (CELL_H + GAP)
      cover(ctx, it, images.get(it.id), cx, cy, CELL_W, CELL_H, 4, theme)
    })
    y += h + 4
  }

  ctx.textAlign = 'right'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = soft
  ctx.font = `600 22px ${FONT}`
  ctx.fillText('Omnio', W - PAD, height - 22)
}
