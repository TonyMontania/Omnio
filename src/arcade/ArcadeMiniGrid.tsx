// One game's grid, drawn like the 1cc chart sheets: a coloured dot and
// the abbreviation on top, one-letter difficulty rows (X, L, H, N, E),
// square cells sharing their lines, and two lines of column labels
// (shot types, then the character once under all of them). Cells the
// game doesn't have are left blank. Click the header to open the game,
// a cell to act on it.

import { useMemo, type CSSProperties } from 'react'
import type { ArcadeGame } from '../types/arcade'
import { cellKey } from '../types/arcade'
import { cellView, columnLabels, isEasyRow, shortDifficulty, type CellView } from './cells'
import { t } from '../i18n'

interface Props {
  game: ArcadeGame
  onOpen: () => void                    // click on the header → open detail view
  onCellClick?: (character: string, difficulty: string) => void
  /** Cells that don't exist stay clickable, so they can be turned back on. */
  showOff?: boolean
  /** Leave out the Easy rows. */
  hideEasy?: boolean
  /** One-letter row labels (X, L, H, N) instead of the full names. */
  shortRows?: boolean
  /** Key of the highlighted cell. */
  selected?: string
}

export default function ArcadeMiniGrid({ game, onOpen, onCellClick, showOff, hideEasy, shortRows, selected }: Props) {
  const grid = game.grid
  const matrix = useMemo(() => {
    if (!grid) return null
    const out = new Map<string, CellView>()
    for (const c of grid.characters) for (const d of grid.difficulties) out.set(cellKey(c, d), cellView(game, c, d))
    return out
  }, [grid, game])

  const labels = useMemo(() => columnLabels(game), [game])
  const abbr = game.abbreviation || game.title.slice(0, 6)
  const dot: CSSProperties = { background: game.color ?? 'var(--accent)' }
  const header = (
    <button type="button" className="arcade-mini-header" onClick={onOpen} title={game.title}>
      <span className="arcade-mini-dot" style={dot} />
      <span className="arcade-mini-abbr">{abbr}</span>
    </button>
  )

  if (!grid || grid.characters.length === 0 || grid.difficulties.length === 0) {
    return (
      <div className="arcade-mini-card">
        {header}
        <button type="button" className="arcade-mini-empty" onClick={onOpen}>{t('No axes yet')}</button>
      </div>
    )
  }

  return (
    <div className="arcade-mini-card">
      {header}
      <table className="arcade-mini-table">
        <tbody>
          {grid.difficulties.filter((d) => !hideEasy || !isEasyRow(d)).map((d) => (
            <tr key={d}>
              <th className="arcade-mini-diff" title={d}>{shortRows ? shortDifficulty(d) : d}</th>
              {grid.characters.map((c) => {
                const cell = matrix!.get(cellKey(c, d))!
                if (cell.off && !showOff) return <td key={c} className="arcade-mini-td off" />
                const tdClass = cell.off ? 'arcade-mini-td is-off' : 'arcade-mini-td'
                const classes = ['arcade-mini-cell']
                if (cell.off) classes.push('off')
                if (selected === cellKey(c, d)) classes.push('selected')
                if (cell.cleared) classes.push('cleared')
                if (cell.flags.has('1cc')) classes.push('is-1cc')
                if (!cell.fill) {
                  if (cell.flags.has('no-miss')) classes.push('is-nm')
                  if (cell.flags.has('no-bomb')) classes.push('is-nb')
                  if (cell.flags.has('pacifist')) classes.push('is-paci')
                }
                if (cell.flags.has('extra-clear')) classes.push('is-ex')
                const style: CSSProperties = {}
                if (cell.fill) style.background = cell.fill
                if (cell.text) style.color = cell.text
                const marks = cell.run ? [cell.run.misses != null && `${cell.run.misses}m`, cell.run.bombs != null && `${cell.run.bombs}b`, ...Array.from(cell.flags)].filter(Boolean).join(', ') : ''
                return (
                  <td key={c} className={tdClass}>
                    <button
                      type="button"
                      className={classes.join(' ')}
                      style={style}
                      onClick={() => onCellClick?.(c, d)}
                      title={cell.off ? t('{c} · {d} — not in this game', { c, d }) : t('{c} · {d}{from}', { c: c, d: d, from: marks ? ' — ' + marks : '' })}
                      aria-label={t('{c} on {d}', { c: c, d: d })}
                    >
                      {cell.top.some(Boolean) && <span className="cell-top">{cell.top.map((v, i) => <span key={i}>{v}</span>)}</span>}
                      {cell.noVertical && <span className="cell-nv" />}
                      {cell.bottom.some(Boolean) && <span className="cell-bottom">{cell.bottom.map((v, i) => <span key={i}>{v}</span>)}</span>}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
          <tr className="arcade-mini-codes">
            <th />
            {labels.top.map((code, i) => <td key={i} className={code.length > 2 ? 'long' : undefined}>{code}</td>)}
          </tr>
          {/* Always present, so the grids of one line end at the same height. */}
          <tr className="arcade-mini-codes groups">
            <th />
            {labels.groups.map((g, i) => <td key={i} colSpan={g.span} className={g.label.length > 2 ? 'long' : undefined}>{g.label || ' '}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
