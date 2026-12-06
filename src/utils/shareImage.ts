// Images to share, drawn on a 1080×1350 canvas (the portrait size most
// social apps show uncropped): a card for one title, a collage of what
// you finished in a month, and your top 10. Picking the items and the
// layout math are plain functions; drawing needs a canvas.

import type { Item } from '../types'
import { CATEGORIES } from '../categories'
import { isAdultItem } from './adultContent'
import { peopleOf, reviewOf, statusOf } from './itemStatus'

export const SHARE_W = 1080
export const SHARE_H = 1350
const PAD = 60
export const FONT = '"Inter", "Segoe UI", system-ui, sans-serif'
const MAX_COLLAGE = 30

const dayOf = (it: Item) => (/^\d{4}-\d{2}-\d{2}/.test(it.finishedAt ?? '') ? it.finishedAt!.slice(0, 10) : '')
const inLibrary = (library: string) => (it: Item) => library === 'all' || it.categoryId === library

/** Months ("YYYY-MM") in which something was finished, newest first. */
export function monthsWithFinishes(items: Item[]): string[] {
  return [...new Set(items.map((i) => dayOf(i).slice(0, 7)).filter(Boolean))].sort().reverse()
}

/** What was finished in a month, in the order it was finished. */
export function finishedInMonth(items: Item[], month: string, library = 'all'): Item[] {
  return items
    .filter((i) => dayOf(i).startsWith(`${month}-`) && inLibrary(library)(i))
    .sort((a, b) => dayOf(a).localeCompare(dayOf(b)) || a.title.localeCompare(b.title))
}

/** Years in which something rated was finished, newest first. */
export function yearsWithRatings(items: Item[]): string[] {
  return [...new Set(items.filter((i) => (i.rating ?? 0) > 0).map((i) => dayOf(i).slice(0, 4)).filter(Boolean))].sort().reverse()
}

/** Highest rated first; ties go to the one finished most recently. */
export function topRated(items: Item[], library = 'all', year = 'all', n = 10): Item[] {
  return items
    .filter((i) => (i.rating ?? 0) > 0 && inLibrary(library)(i) && (year === 'all' || dayOf(i).startsWith(year)))
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || dayOf(b).localeCompare(dayOf(a)) || a.title.localeCompare(b.title))
    .slice(0, n)
}

/** The column count that gives the biggest 3:4 covers for n items in a w×h box. */
export function gridFor(n: number, w: number, h: number, gap: number): { cols: number; rows: number; cellW: number; cellH: number } {
  let best = { cols: 1, rows: Math.max(1, n), cellW: 0, cellH: 0 }
  for (let cols = 1; cols <= Math.max(1, n); cols++) {
    const rows = Math.ceil(n / cols)
    let cellW = (w - gap * (cols - 1)) / cols
    let cellH = (cellW * 4) / 3
    if (rows * cellH + gap * (rows - 1) > h) {
      cellH = (h - gap * (rows - 1)) / rows
      cellW = (cellH * 3) / 4
    }
    if (cellW > best.cellW) best = { cols, rows, cellW: Math.floor(cellW), cellH: Math.floor(cellH) }
  }
  return best
}

/** Splits text into at most maxLines lines no wider than maxW, ending in … when cut. */
export function wrapLines(measure: (s: string) => number, text: string, maxW: number, maxLines: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (!line || measure(next) <= maxW) line = next
    else { lines.push(line); line = word }
  }
  if (line) lines.push(line)
  const cut = lines.length > maxLines
  const fit = (l: string, force: boolean) => {
    if (!force && measure(l) <= maxW) return l
    while (l.length > 1 && measure(`${l}…`) > maxW) l = l.slice(0, -1).trimEnd()
    return `${l}…`
  }
  const out = lines.slice(0, maxLines)
  return out.map((l, i) => fit(l, cut && i === out.length - 1))
}

export const stars = (r: number) => `${'★'.repeat(Math.floor(r))}${r % 1 >= 0.5 ? '½' : ''}`

export type ShareSpec =
  | { kind: 'card'; item: Item; finishedLabel?: string }
  | { kind: 'month' | 'top'; items: Item[]; title: string; subtitle: string }

export interface ShareTheme { dark: boolean; accent: string; blurAdult: boolean }

export type Images = Map<string, HTMLImageElement | null>

export function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function cover(ctx: CanvasRenderingContext2D, it: Item, img: HTMLImageElement | null | undefined, x: number, y: number, w: number, h: number, r: number, theme: ShareTheme) {
  ctx.save()
  rounded(ctx, x, y, w, h, r)
  ctx.clip()
  if (img) {
    const k = Math.max(w / img.width, h / img.height)
    if (theme.blurAdult && isAdultItem(it)) ctx.filter = `blur(${Math.round(w / 12)}px)`
    ctx.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k)
    ctx.filter = 'none'
  } else {
    ctx.fillStyle = theme.dark ? '#262732' : '#e4e4ea'
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = theme.dark ? '#6f7080' : '#9a9aa6'
    ctx.font = `600 ${Math.round(w * 0.4)}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText((it.title || '?').charAt(0).toUpperCase(), x + w / 2, y + h / 2)
  }
  ctx.restore()
}

const libraryOf = (it: Item) => CATEGORIES.find((c) => c.id === it.categoryId)?.label ?? it.categoryId
const yearOf = (it: Item) => it.releaseYear ?? it.releaseDate?.slice(0, 4) ?? ''

function drawCard(ctx: CanvasRenderingContext2D, it: Item, finishedLabel: string | undefined, images: Images, theme: ShareTheme, ink: string, soft: string) {
  const img = images.get(it.id)
  if (img && !(theme.blurAdult && isAdultItem(it))) {
    ctx.save()
    ctx.filter = 'blur(60px)'
    const k = Math.max(SHARE_W / img.width, SHARE_H / img.height) * 1.2
    ctx.drawImage(img, (SHARE_W - img.width * k) / 2, (SHARE_H - img.height * k) / 2, img.width * k, img.height * k)
    ctx.restore()
    ctx.fillStyle = theme.dark ? 'rgba(16,17,22,0.62)' : 'rgba(251,251,253,0.72)'
    ctx.fillRect(0, 0, SHARE_W, SHARE_H)
  }
  const cw = 500
  const ch = Math.round((cw * 4) / 3)
  const cx = (SHARE_W - cw) / 2
  const cy = 96
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.35)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 14
  rounded(ctx, cx, cy, cw, ch, 18)
  ctx.fillStyle = theme.dark ? '#262732' : '#e4e4ea'
  ctx.fill()
  ctx.restore()
  cover(ctx, it, img, cx, cy, cw, ch, 18, theme)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  let y = cy + ch + 76
  ctx.fillStyle = ink
  ctx.font = `700 56px ${FONT}`
  for (const line of wrapLines((s) => ctx.measureText(s).width, it.title, SHARE_W - PAD * 2, 2)) {
    ctx.fillText(line, SHARE_W / 2, y)
    y += 64
  }
  const sub = [libraryOf(it), yearOf(it), peopleOf(it).slice(0, 2).join(', ')].filter(Boolean).join(' · ')
  ctx.fillStyle = soft
  ctx.font = `400 28px ${FONT}`
  ctx.fillText(wrapLines((s) => ctx.measureText(s).width, sub, SHARE_W - PAD * 2, 1)[0] ?? '', SHARE_W / 2, y - 6)
  y += 52
  if (it.rating) {
    ctx.fillStyle = theme.accent
    ctx.font = `600 44px ${FONT}`
    ctx.fillText(`${stars(it.rating)}  ${it.rating}`, SHARE_W / 2, y)
    y += 50
  }
  const meta = [statusOf(it), finishedLabel].filter(Boolean).join(' · ')
  if (meta) {
    ctx.fillStyle = soft
    ctx.font = `400 26px ${FONT}`
    ctx.fillText(meta, SHARE_W / 2, y)
    y += 46
  }
  const review = reviewOf(it)?.trim()
  const room = Math.floor((SHARE_H - 70 - y) / 38)
  if (review && room > 0) {
    ctx.fillStyle = ink
    ctx.font = `italic 400 28px ${FONT}`
    y += 8
    for (const line of wrapLines((s) => ctx.measureText(s).width, `“${review}”`, SHARE_W - PAD * 2 - 40, Math.min(room, 5))) {
      ctx.fillText(line, SHARE_W / 2, y)
      y += 38
    }
  }
}

function header(ctx: CanvasRenderingContext2D, title: string, subtitle: string, ink: string, soft: string) {
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = ink
  ctx.font = `700 60px ${FONT}`
  ctx.fillText(wrapLines((s) => ctx.measureText(s).width, title, SHARE_W - PAD * 2, 1)[0] ?? '', PAD, 120)
  ctx.fillStyle = soft
  ctx.font = `400 30px ${FONT}`
  ctx.fillText(subtitle, PAD, 168)
}

function drawCollage(ctx: CanvasRenderingContext2D, items: Item[], images: Images, theme: ShareTheme) {
  const shown = items.slice(0, MAX_COLLAGE)
  const extra = items.length - shown.length
  const top = 210
  const areaH = SHARE_H - top - 80
  const gap = 14
  const g = gridFor(shown.length, SHARE_W - PAD * 2, areaH, gap)
  const gridW = g.cols * g.cellW + gap * (g.cols - 1)
  const gridH = g.rows * g.cellH + gap * (g.rows - 1)
  const x0 = (SHARE_W - gridW) / 2
  const y0 = top + Math.max(0, (areaH - gridH) / 2)
  const radius = Math.max(6, Math.round(g.cellW / 20))
  shown.forEach((it, i) => {
    const x = x0 + (i % g.cols) * (g.cellW + gap)
    const y = y0 + Math.floor(i / g.cols) * (g.cellH + gap)
    cover(ctx, it, images.get(it.id), x, y, g.cellW, g.cellH, radius, theme)
    const last = i === shown.length - 1 && extra > 0
    if (last) {
      ctx.save()
      rounded(ctx, x, y, g.cellW, g.cellH, radius)
      ctx.fillStyle = 'rgba(0,0,0,0.6)'
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.font = `700 ${Math.round(g.cellW / 4)}px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`+${extra + 1}`, x + g.cellW / 2, y + g.cellH / 2)
      ctx.restore()
    } else if (it.rating && g.cellW >= 120) {
      const fs = Math.round(Math.min(26, g.cellW / 8))
      ctx.font = `600 ${fs}px ${FONT}`
      const label = `★ ${it.rating}`
      const bw = ctx.measureText(label).width + fs
      rounded(ctx, x + 8, y + g.cellH - fs * 1.7 - 8, bw, fs * 1.7, fs * 0.85)
      ctx.fillStyle = 'rgba(0,0,0,0.65)'
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, x + 8 + fs / 2, y + g.cellH - fs * 0.85 - 8)
    }
  })
}

function drawTop(ctx: CanvasRenderingContext2D, items: Item[], images: Images, theme: ShareTheme, ink: string, soft: string) {
  const top = 220
  const rowH = Math.floor((SHARE_H - top - 70) / 10)
  const cw = Math.round((rowH - 14) * 0.75)
  items.slice(0, 10).forEach((it, i) => {
    const y = top + i * rowH
    const mid = y + (rowH - 14) / 2
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillStyle = theme.accent
    ctx.font = `800 44px ${FONT}`
    ctx.fillText(String(i + 1), PAD + 28, mid)
    cover(ctx, it, images.get(it.id), PAD + 76, y, cw, rowH - 14, 8, theme)
    const tx = PAD + 76 + cw + 24
    ctx.font = `600 34px ${FONT}`
    const rating = it.rating ? `★ ${it.rating}` : ''
    const rw = rating ? ctx.measureText(rating).width + 24 : 0
    const maxW = SHARE_W - PAD - tx - rw
    ctx.textAlign = 'left'
    ctx.fillStyle = ink
    ctx.fillText(wrapLines((s) => ctx.measureText(s).width, it.title, maxW, 1)[0] ?? '', tx, mid - 18)
    ctx.fillStyle = soft
    ctx.font = `400 24px ${FONT}`
    const sub = [libraryOf(it), yearOf(it), peopleOf(it)[0]].filter(Boolean).join(' · ')
    ctx.fillText(wrapLines((s) => ctx.measureText(s).width, sub, maxW, 1)[0] ?? '', tx, mid + 22)
    if (rating) {
      ctx.textAlign = 'right'
      ctx.fillStyle = theme.accent
      ctx.font = `600 34px ${FONT}`
      ctx.fillText(rating, SHARE_W - PAD, mid)
    }
  })
}

/** Draws the image for spec onto canvas, with covers already loaded by item id. */
export function drawShareImage(canvas: HTMLCanvasElement, spec: ShareSpec, images: Images, theme: ShareTheme) {
  canvas.width = SHARE_W
  canvas.height = SHARE_H
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  const ink = theme.dark ? '#f2f2f5' : '#1d1d22'
  const soft = theme.dark ? '#a0a0ad' : '#6b6b76'
  ctx.fillStyle = theme.dark ? '#16171d' : '#fbfbfd'
  ctx.fillRect(0, 0, SHARE_W, SHARE_H)
  if (spec.kind === 'card') drawCard(ctx, spec.item, spec.finishedLabel, images, theme, ink, soft)
  else {
    header(ctx, spec.title, spec.subtitle, ink, soft)
    if (spec.kind === 'month') drawCollage(ctx, spec.items, images, theme)
    else drawTop(ctx, spec.items, images, theme, ink, soft)
  }
  ctx.textAlign = 'right'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = soft
  ctx.font = `600 24px ${FONT}`
  ctx.fillText('Omnio', SHARE_W - PAD, SHARE_H - 34)
}

/** The items whose covers spec draws. */
export const itemsOf = (spec: ShareSpec): Item[] => (spec.kind === 'card' ? [spec.item] : spec.items.slice(0, spec.kind === 'top' ? 10 : MAX_COLLAGE))
