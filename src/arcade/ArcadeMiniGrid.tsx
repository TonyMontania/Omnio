// Compact single-game mini-grid, doopu-style. Difficulties are rows
// (top-to-bottom L → H → N → E → EX), characters are columns. Each
// cell is a plain square that fills with the run's flags. Character
// short codes render UNDER the grid; the game abbreviation renders
// above it as the header. Click a cell to open the run editor pre-
// filtered to that character × difficulty.

import { useMemo, type CSSProperties } from 'react'
import type { ArcadeGame } from '../types/arcade'
import { cellKey } from '../types/arcade'
import { cellView, type CellView } from './cells'
import { t } from '../i18n'
import { assetSrc } from '../types'

// Derive a two-letter code from a character name when the game's
// `characterCodes` array wasn't populated by a template.
function fallbackCode(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

interface Props {
  game: ArcadeGame
  onOpen: () => void                    // click on the header → open detail view
  onCellClick?: (character: string, difficulty: string) => void
  /** Cells that don't exist stay clickable, so they can be turned back on. */
  showOff?: boolean
}

export default function ArcadeMiniGrid({ game, onOpen, onCellClick, showOff }: Props) {
  const grid = game.grid
  const matrix = useMemo(() => {
    if (!grid) return null
    const out = new Map<string, CellView>()
    for (const c of grid.characters) for (const d of grid.difficulties) out.set(cellKey(c, d), cellView(game, c, d))
    return out
  }, [grid, game])

  const codes = game.characterCodes && game.characterCodes.length === grid?.characters.length
    ? game.characterCodes
    : grid?.characters.map(fallbackCode) ?? []
  const abbr = game.abbreviation || game.title.slice(0, 6)

  if (!grid) {
    return (
      <div className="arcade-mini-card">
        <button type="button" className="arcade-mini-header" onClick={onOpen}>
          <div className="arcade-mini-logo-box">
            {game.logo
              ? <img className="arcade-mini-logo" src={assetSrc(game.logo)} alt="" />
              : <span className="arcade-mini-logo-fallback">{abbr.slice(0, 2)}</span>}
          </div>
          <span className="arcade-mini-abbr">{abbr}</span>
        </button>
        <div className="arcade-mini-empty hint">{t('no grid')}</div>
      </div>
    )
  }

  return (
    <div className="arcade-mini-card">
      <button type="button" className="arcade-mini-header" onClick={onOpen} title={game.title}>
        {game.logo
          ? <img className="arcade-mini-logo" src={assetSrc(game.logo)} alt={abbr} />
          : <span className="arcade-mini-abbr-only">◆ {abbr}</span>}
        {game.logo && <span className="arcade-mini-abbr">{abbr}</span>}
      </button>
      <table className="arcade-mini-table">
        <tbody>
          {grid.difficulties.map((d) => (
            <tr key={d}>
              <th className="arcade-mini-diff">{d}</th>
              {grid.characters.map((c) => {
                const cell = matrix!.get(cellKey(c, d))!
                if (cell.off && !showOff) return <td key={c} className="arcade-mini-td off" />
                const classes = ['arcade-mini-cell']
                if (cell.off) classes.push('off')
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
                  <td key={c} className="arcade-mini-td">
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
            {codes.map((code, i) => <td key={i} className={code.length > 3 ? 'long' : undefined}>{code}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
