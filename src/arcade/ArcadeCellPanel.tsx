// Panel for one grid cell on a game's page: whether the combination
// exists in the game, its own fill and text colours, its runs, and a
// shortcut to log a run there.

import type { ArcadeGame, CellStyle } from '../types/arcade'
import { cellKey, RUN_FLAG_OPTIONS } from '../types/arcade'
import { cellView } from './cells'
import { locale, plural, t } from '../i18n'

interface Props {
  game: ArcadeGame
  character: string
  difficulty: string
  onUpdate: (patch: Partial<ArcadeGame>) => void
  onLogRun: () => void
  onClose: () => void
}

export default function ArcadeCellPanel({ game, character, difficulty, onUpdate, onLogRun, onClose }: Props) {
  const grid = game.grid
  if (!grid) return null
  const key = cellKey(character, difficulty)
  const cell = cellView(game, character, difficulty)
  const style = grid.cellStyles?.[key] ?? {}

  const setOff = (off: boolean) => {
    const rest = (grid.disabledCells ?? []).filter((k) => k !== key)
    onUpdate({ grid: { ...grid, disabledCells: off ? [...rest, key] : rest } })
  }
  const setStyle = (patch: CellStyle) => {
    const next: CellStyle = { ...style, ...patch }
    const all = { ...grid.cellStyles }
    if (!next.fill && !next.text) delete all[key]
    else all[key] = next
    onUpdate({ grid: { ...grid, cellStyles: all } })
  }

  return (
    <div className="arcade-cell-panel">
      <div className="arcade-cell-panel-head">
        <strong>{character} · {difficulty}</strong>
        <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
      </div>
      <label className="arcade-cell-check">
        <input type="checkbox" checked={!cell.off} onChange={(e) => setOff(!e.target.checked)} />
        {t('This combination exists in the game')}
      </label>
      {!cell.off && (
        <>
          <div className="arcade-cell-colors">
            <label>
              {t('Cell fill')}
              <input type="color" value={style.fill ?? cell.fill ?? game.color ?? '#7f7f7f'} onChange={(e) => setStyle({ fill: e.target.value })} />
            </label>
            <label>
              {t('Text')}
              <input type="color" value={style.text ?? cell.text ?? '#000000'} onChange={(e) => setStyle({ text: e.target.value })} />
            </label>
            {(style.fill || style.text) && (
              <button type="button" className="ghost-btn compact" onClick={() => setStyle({ fill: undefined, text: undefined })}>{t('Default colours')}</button>
            )}
          </div>
          {cell.runs.length > 0 ? (
            <ul className="arcade-cell-runs">
              {cell.runs.map((r) => (
                <li key={r.id}>
                  <span>{r.date}</span>
                  {r.score != null && <span>{r.score.toLocaleString(locale())}</span>}
                  {r.misses != null && <span>{plural(r.misses, '{n} miss', '{n} misses')}</span>}
                  {r.bombs != null && <span>{plural(r.bombs, '{n} bomb', '{n} bombs')}</span>}
                  {r.flags.map((f) => <span key={f} className="arcade-flag-tag">{RUN_FLAG_OPTIONS.find((o) => o.value === f)?.short ?? f}</span>)}
                </li>
              ))}
            </ul>
          ) : <p className="hint">{t('No runs here yet.')}</p>}
          <button type="button" className="add-btn" onClick={onLogRun}>{t('+ Log a run here')}</button>
        </>
      )}
    </div>
  )
}
