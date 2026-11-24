// Saves the grid games as one shareable PNG, like the 1cc chart sheets:
// main games, then the Extra block, then a legend. Options: transparent
// background, Extra games, Easy rows and the legend.

import { useEffect, useMemo, useState } from 'react'
import type { ArcadeGame } from '../types/arcade'
import { cellView, columnLabels, shortDifficulty } from './cells'
import { t } from '../i18n'

interface Props {
  games: ArcadeGame[]
  onClose: () => void
}

interface Options {
  transparent: boolean
  extra: boolean
  easy: boolean
  legend: boolean
  short: boolean
}

const OPT_KEY = 'omnio.arcadeExport'
const CELL = 18
const GAP = 18
const PAD = 16
const HEAD = 18
const CODES = 22
const FONT = '"JetBrains Mono", ui-monospace, Consolas, monospace'
const INK = '#222222'
const LINE = '#8a8a8a'

function readOptions(): Options {
  const base: Options = { transparent: true, extra: true, easy: false, legend: true, short: false }
  try { return { ...base, ...JSON.parse(localStorage.getItem(OPT_KEY) ?? '{}') } } catch { return base }
}

const isEasy = (row: string) => /^easy\b/i.test(row)

interface Block { game: ArcadeGame; rows: string[]; rowLabels: string[]; labelW: number; w: number; h: number }

function blockFor(ctx: CanvasRenderingContext2D, game: ArcadeGame, opts: Options): Block | null {
  const g = game.grid
  if (!g || g.characters.length === 0) return null
  const rows = g.difficulties.filter((d) => (opts.easy || !isEasy(d)) && g.characters.some((c) => !cellView(game, c, d).off))
  if (rows.length === 0) return null
  ctx.font = `10px ${FONT}`
  const rowLabels = rows.map((r) => (opts.short ? shortDifficulty(r) : r))
  const labelW = Math.ceil(Math.max(...rowLabels.map((r) => ctx.measureText(r).width))) + 6
  const titleW = Math.ceil(ctx.measureText(game.abbreviation || game.title).width) + 12
  const w = Math.max(labelW + g.characters.length * CELL, titleW)
  return { game, rows, rowLabels, labelW, w, h: HEAD + rows.length * CELL + CODES }
}

/** Places blocks left to right, wrapping at `maxW`. Returns positions and the total height. */
function flow(blocks: Block[], maxW: number, top: number) {
  const out: { b: Block; x: number; y: number }[] = []
  let x = PAD, y = top, rowH = 0
  for (const b of blocks) {
    if (x > PAD && x + b.w > maxW - PAD) { x = PAD; y += rowH + GAP; rowH = 0 }
    out.push({ b, x, y })
    x += b.w + GAP
    rowH = Math.max(rowH, b.h)
  }
  return { placed: out, bottom: blocks.length ? y + rowH : top }
}

function drawCell(ctx: CanvasRenderingContext2D, game: ArcadeGame, c: string, d: string, x: number, y: number) {
  const cell = cellView(game, c, d)
  if (cell.off) return
  const fill = cell.fill ?? (cell.cleared ? '#7aa2ff' : undefined)
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, CELL, CELL) }
  ctx.strokeStyle = LINE
  ctx.lineWidth = 1
  ctx.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1)
  ctx.fillStyle = cell.text ?? INK
  ctx.font = `7px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  cell.top.forEach((v, i) => { if (v) ctx.fillText(v, x + 3.5 + i * 5.5, y + 5) })
  cell.bottom.forEach((v, i) => { if (v) ctx.fillText(v, x + 3.5 + i * 5.5, y + 13.5) })
  if (cell.noVertical) {
    ctx.strokeStyle = cell.text ?? INK
    ctx.beginPath(); ctx.moveTo(x + 2, y + CELL / 2 + 0.5); ctx.lineTo(x + CELL - 2, y + CELL / 2 + 0.5); ctx.stroke()
  }
}

function drawBlock(ctx: CanvasRenderingContext2D, { b, x, y }: { b: Block; x: number; y: number }) {
  const { game, rows, labelW } = b
  const g = game.grid!
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = game.color ?? '#7aa2ff'
  ctx.beginPath(); ctx.arc(x + labelW + 3, y + HEAD / 2, 3, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = INK
  ctx.font = `bold 11px ${FONT}`
  ctx.fillText((game.abbreviation || game.title).toUpperCase(), x + labelW + 9, y + HEAD / 2)
  ctx.font = `10px ${FONT}`
  rows.forEach((d, ri) => {
    const cy = y + HEAD + ri * CELL
    ctx.fillStyle = INK
    ctx.textAlign = 'right'
    ctx.font = `10px ${FONT}`
    ctx.fillText(b.rowLabels[ri], x + labelW - 4, cy + CELL / 2)
    g.characters.forEach((c, ci) => drawCell(ctx, game, c, d, x + labelW + ci * CELL, cy))
  })
  const labels = columnLabels(game)
  const base = y + HEAD + rows.length * CELL
  ctx.fillStyle = INK
  ctx.textAlign = 'center'
  labels.top.forEach((code, ci) => {
    ctx.font = `${code.length > 2 ? 6 : 8}px ${FONT}`
    ctx.fillText(code, x + labelW + ci * CELL + CELL / 2, base + 6)
  })
  let col = 0
  for (const grp of labels.groups) {
    if (grp.label) {
      ctx.font = `${grp.label.length > 2 ? 6 : 8}px ${FONT}`
      ctx.fillText(grp.label, x + labelW + (col + grp.span / 2) * CELL, base + 16)
    }
    col += grp.span
  }
}

function drawTitle(ctx: CanvasRenderingContext2D, text: string, y: number, width: number) {
  ctx.fillStyle = INK
  ctx.font = `bold 12px ${FONT}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, PAD, y + 8)
  ctx.strokeStyle = LINE
  ctx.beginPath(); ctx.moveTo(PAD, y + 18.5); ctx.lineTo(width - PAD, y + 18.5); ctx.stroke()
}

const LEGEND_H = 64

function drawLegend(ctx: CanvasRenderingContext2D, y: number, width: number) {
  const items: [string, (x: number) => void][] = [
    [t('Cleared'), (x) => { ctx.fillStyle = '#7aa2ff'; ctx.fillRect(x, y, CELL, CELL) }],
    [t('Misses · bombs · starting lives'), (x) => { ctx.fillStyle = INK; ctx.font = `7px ${FONT}`; ctx.textAlign = 'center'; ['1', '2', '3'].forEach((v, i) => ctx.fillText(v, x + 3.5 + i * 5.5, y + 5)) }],
    [t('No vertical movement'), (x) => { ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x + 2, y + CELL / 2 + 0.5); ctx.lineTo(x + CELL - 2, y + CELL / 2 + 0.5); ctx.stroke() }],
    [t('F no focus · P pacifist · U game-specific limit'), (x) => { ctx.fillStyle = INK; ctx.font = `7px ${FONT}`; ctx.textAlign = 'center'; ['F', 'P', 'U'].forEach((v, i) => ctx.fillText(v, x + 3.5 + i * 5.5, y + 13.5)) }],
  ]
  drawTitle(ctx, t('LEGEND'), y, width)
  y += 28
  let x = PAD
  ctx.textBaseline = 'middle'
  for (const [label, mark] of items) {
    mark(x)
    ctx.strokeStyle = LINE
    ctx.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1)
    ctx.fillStyle = INK
    ctx.font = `10px ${FONT}`
    ctx.textAlign = 'left'
    ctx.fillText(label, x + CELL + 6, y + CELL / 2)
    x += CELL + 18 + ctx.measureText(label).width
  }
}

function render(games: ArcadeGame[], opts: Options): HTMLCanvasElement {
  const scale = 2
  const probe = document.createElement('canvas').getContext('2d')!
  const grids = games.filter((g) => g.type === 'grid').sort((a, b) => a.createdAt - b.createdAt)
  const main = grids.filter((g) => g.section !== 'extra').map((g) => blockFor(probe, g, opts)).filter((b): b is Block => !!b)
  const extra = opts.extra ? grids.filter((g) => g.section === 'extra').map((g) => blockFor(probe, g, opts)).filter((b): b is Block => !!b) : []
  const widest = Math.max(0, ...[...main, ...extra].map((b) => b.w))
  const width = Math.max(1100, widest + PAD * 2)
  let y = PAD
  const mainFlow = flow(main, width, y + 26)
  y = main.length ? mainFlow.bottom + GAP : y
  const extraTop = y
  const extraFlow = flow(extra, width, y + 26)
  y = extra.length ? extraFlow.bottom + GAP : y
  const legendTop = y
  if (opts.legend) y += LEGEND_H
  const height = y + PAD

  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  if (!opts.transparent) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, width, height) }
  if (main.length) { drawTitle(ctx, t('1CC CHART'), PAD, width); mainFlow.placed.forEach((p) => drawBlock(ctx, p)) }
  if (extra.length) { drawTitle(ctx, t('EXTRA'), extraTop, width); extraFlow.placed.forEach((p) => drawBlock(ctx, p)) }
  if (opts.legend) drawLegend(ctx, legendTop, width)
  return canvas
}

export default function ArcadeExportModal({ games, onClose }: Props) {
  const [opts, setOpts] = useState<Options>(readOptions)
  const url = useMemo(() => {
    try { return render(games, opts).toDataURL('image/png') } catch { return null }
  }, [games, opts])
  useEffect(() => {
    try { localStorage.setItem(OPT_KEY, JSON.stringify(opts)) } catch { /* not remembered */ }
  }, [opts])

  const save = () => {
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = `omnio-arcade-${new Date().toISOString().slice(0, 10)}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const box = (key: keyof Options, label: string) => (
    <label className="arcade-cell-check">
      <input type="checkbox" checked={opts[key]} onChange={(e) => setOpts((o) => ({ ...o, [key]: e.target.checked }))} />
      {label}
    </label>
  )

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel arcade-export-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Save the chart as an image')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <div className="arcade-export-options">
            {box('transparent', t('Transparent background'))}
            {box('extra', t('Show Extra games'))}
            {box('easy', t('Show Easy rows'))}
            {box('legend', t('Show the legend'))}
            {box('short', t('Short row names (X, L, H, N)'))}
          </div>
          <div className={`arcade-export-preview${opts.transparent ? ' checker' : ''}`}>
            {url ? <img src={url} alt={t('Chart preview')} /> : <p className="hint">{t('Drawing…')}</p>}
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" disabled={!url} onClick={save}>{t('Save PNG')}</button>
        </div>
      </div>
    </div>
  )
}
