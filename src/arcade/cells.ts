// What one grid cell shows, shared by the on-screen grids and the image
// export: the run that represents it, its colours, and the small marks
// (misses, bombs and starting lives on top; F, P and U below; a line
// through the middle for no vertical movement).

import type { ArcadeGame, Run, RunFlag } from '../types/arcade'
import { cellKey } from '../types/arcade'

export interface CellView {
  off: boolean
  cleared: boolean
  flags: Set<RunFlag>
  run?: Run
  runs: Run[]
  /** Custom fill, or the game colour when cleared. Undefined uses the theme. */
  fill?: string
  /** Custom text colour, or a readable one against `fill`. */
  text?: string
  top: string[]
  bottom: string[]
  noVertical: boolean
}

/** Best attempt in a cell: a 1cc first, then the fewest misses and bombs. */
function pickRun(runs: Run[]): Run | undefined {
  return [...runs].sort((a, b) =>
    Number(b.flags.includes('1cc')) - Number(a.flags.includes('1cc')) ||
    (a.misses ?? 99) - (b.misses ?? 99) ||
    (a.bombs ?? 99) - (b.bombs ?? 99) ||
    (b.score ?? 0) - (a.score ?? 0))[0]
}

/** Black or white, whichever reads better on a hex colour. */
export function readableOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '#000000'
  const n = parseInt(m[1], 16)
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.55 ? '#000000' : '#ffffff'
}

export function isCellOff(game: ArcadeGame, character: string, difficulty: string): boolean {
  return !!game.grid?.disabledCells?.includes(cellKey(character, difficulty))
}

export function cellView(game: ArcadeGame, character: string, difficulty: string): CellView {
  const key = cellKey(character, difficulty)
  const runs = game.runs.filter((r) => r.character === character && r.difficulty === difficulty)
  const run = pickRun(runs)
  const flags = new Set<RunFlag>(run?.flags ?? [])
  const style = game.grid?.cellStyles?.[key]
  const cleared = runs.length > 0
  const fill = style?.fill ?? (cleared ? game.color : undefined)
  const text = style?.text ?? (fill ? readableOn(fill) : undefined)
  const top: string[] = []
  const bottom: string[] = []
  if (run) {
    top.push(run.misses != null ? String(run.misses) : '', run.bombs != null ? String(run.bombs) : '', run.startLives != null ? String(run.startLives) : '')
    bottom.push(flags.has('no-focus') ? 'F' : '', flags.has('pacifist') ? 'P' : '', flags.has('unique') ? 'U' : '')
  }
  return {
    off: !!game.grid?.disabledCells?.includes(key),
    cleared,
    flags,
    run,
    runs,
    fill,
    text,
    top,
    bottom,
    noVertical: flags.has('no-vertical'),
  }
}

/** Cleared cells of a grid game's board, and how many it has. */
export function boardProgress(game: ArcadeGame): { cleared: number; total: number } {
  const g = game.grid
  if (!g) return { cleared: 0, total: 0 }
  const off = new Set(g.disabledCells ?? [])
  const done = new Set(game.runs.map((r) => cellKey(r.character ?? '', r.difficulty ?? '')))
  let cleared = 0
  let total = 0
  for (const c of g.characters) for (const d of g.difficulties) {
    const k = cellKey(c, d)
    if (off.has(k)) continue
    total++
    if (done.has(k)) cleared++
  }
  return { cleared, total }
}
