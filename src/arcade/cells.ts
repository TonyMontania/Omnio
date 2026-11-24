// What one grid cell shows, shared by the on-screen grids and the image
// export: the run that represents it, its colours, and the small marks
// (misses, bombs and starting lives on top; F, P and U below; a line
// through the middle for no vertical movement).

import type { ArcadeGame, Run, RunFlag } from '../types/arcade'
import { cellKey } from '../types/arcade'
import { touhouRelease } from './touhouTemplates'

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

const DIFF_LETTER: Record<string, string> = { extra: 'X', lunatic: 'L', hard: 'H', normal: 'N', easy: 'E', phantasm: 'P' }

/** Row label the way the 1cc charts write it: X, L, H, N, E, P; "Lunatic B" becomes B-L. */
export function shortDifficulty(d: string): string {
  const words = d.trim().split(/\s+/)
  const letter = DIFF_LETTER[words[0].toLowerCase()]
  if (letter && words.length === 1) return letter
  if (letter && words.length === 2 && words[1].length <= 2) return `${words[1].toUpperCase()}-${letter}`
  return d.length <= 3 ? d : d.slice(0, 3)
}

// Code from a character name when the game has no codes of its own.
function fallbackCode(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export interface ColumnLabels {
  /** Line right under the cells: the shot type (A, B, SP…), or the whole code. */
  top: string[]
  /** Second line: the character, once per run of their shot types. */
  groups: { label: string; span: number }[]
}

/**
 * Column labels in two lines, like the 1cc charts: "Reimu A", "Reimu B"
 * show A and B with one R under both. Columns without siblings show
 * their code on the first line.
 */
export function columnLabels(game: ArcadeGame): ColumnLabels {
  const chars = game.grid?.characters ?? []
  const codes = game.characterCodes && game.characterCodes.length === chars.length ? game.characterCodes : chars.map(fallbackCode)
  const stem = (name: string) => { const w = name.trim().split(/\s+/); return w.length > 1 ? w.slice(0, -1).join(' ') : '' }
  const top: string[] = []
  const groups: { label: string; span: number }[] = []
  let i = 0
  while (i < chars.length) {
    const s = stem(chars[i])
    let j = i + 1
    if (s) while (j < chars.length && stem(chars[j]) === s) j++
    const run = codes.slice(i, j)
    if (run.length > 1) {
      let prefix = run[0]
      for (const c of run) while (!c.startsWith(prefix)) prefix = prefix.slice(0, -1)
      if (prefix && run.every((c) => c.length > prefix.length)) {
        top.push(...run.map((c) => c.slice(prefix.length)))
        groups.push({ label: prefix, span: run.length })
        i = j
        continue
      }
    }
    for (const c of run) { top.push(c); groups.push({ label: '', span: 1 }) }
    i = j
  }
  return { top, groups }
}

export const isEasyRow = (row: string) => row.trim().toLowerCase().split(' ')[0] === 'easy'

/** Number in the series as a sortable value ("12.5" → 12.5). */
function numberOf(g: ArcadeGame): number | undefined {
  const n = parseFloat((g.number ?? touhouRelease(g).number ?? '').replace(',', '.'))
  return Number.isFinite(n) ? n : undefined
}

export type ArcadeSort = 'number' | 'release' | 'title' | 'added'

/** Games in the chosen order; games missing the value go last, by when they were added. */
export function sortGames(games: ArcadeGame[], sort: ArcadeSort): ArcadeGame[] {
  const added = (a: ArcadeGame, b: ArcadeGame) => a.createdAt - b.createdAt
  const date = (g: ArcadeGame) => g.releaseDate || touhouRelease(g).releaseDate || undefined
  const missingLast = <T,>(x: T | undefined, y: T | undefined, cmp: (a: T, b: T) => number) =>
    x === undefined ? (y === undefined ? 0 : 1) : y === undefined ? -1 : cmp(x, y)
  return [...games].sort((a, b) => {
    switch (sort) {
      case 'number': return missingLast(numberOf(a), numberOf(b), (x, y) => x - y) || missingLast(date(a), date(b), (x, y) => x.localeCompare(y)) || added(a, b)
      case 'release': return missingLast(date(a), date(b), (x, y) => x.localeCompare(y)) || missingLast(numberOf(a), numberOf(b), (x, y) => x - y) || added(a, b)
      case 'title': return a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true })
      default: return added(a, b)
    }
  })
}
