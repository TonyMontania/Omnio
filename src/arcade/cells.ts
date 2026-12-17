import type { ArcadeGame, Run, RunFlag } from '../types/arcade'
import { cellKey } from '../types/arcade'
import { touhouRelease } from './touhouTemplates'

export interface CellView {
  off: boolean
  cleared: boolean
  flags: Set<RunFlag>
  run?: Run
  runs: Run[]
  fill?: string
  text?: string
  top: string[]
  bottom: string[]
  noVertical: boolean
}

function pickRun(runs: Run[]): Run | undefined {
  return [...runs].sort((a, b) =>
    Number(b.flags.includes('1cc')) - Number(a.flags.includes('1cc')) ||
    (a.misses ?? 99) - (b.misses ?? 99) ||
    (a.bombs ?? 99) - (b.bombs ?? 99) ||
    (b.score ?? 0) - (a.score ?? 0))[0]
}

export function readableOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '#000000'
  const n = parseInt(m[1], 16)
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.55 ? '#000000' : '#ffffff'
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

export function shortDifficulty(d: string): string {
  const words = d.trim().split(/\s+/)
  const letter = DIFF_LETTER[words[0].toLowerCase()]
  if (letter && words.length === 1) return letter
  if (letter && words.length === 2 && words[1].length <= 2) return `${words[1].toUpperCase()}-${letter}`
  return d.length <= 3 ? d : d.slice(0, 3)
}

function fallbackCode(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export interface ColumnLabels {
  top: string[]
  groups: { label: string; span: number }[]
}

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

function numberOf(g: ArcadeGame): number | undefined {
  const n = parseFloat((g.number ?? touhouRelease(g).number ?? '').replace(',', '.'))
  return Number.isFinite(n) ? n : undefined
}

export type ArcadeSort = 'number' | 'release' | 'title' | 'added'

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
