// Panel for one grid cell, with the same controls as the 1cc chart
// sheets: cleared, no vertical, no focus, pacifist, game-specific limit,
// starting lives, misses, bombs, and the cell's own colours. Changes go
// to the cell's best run (one is created when the cell has none). Also
// lets the cell be marked as not in the game.

import RunVideo from './RunVideo'
import type { ArcadeGame, CellStyle, Run, RunFlag } from '../types/arcade'
import { cellKey, RUN_FLAG_OPTIONS } from '../types/arcade'
import { cellView } from './cells'
import { locale, plural, t } from '../i18n'

interface Props {
  game: ArcadeGame
  character: string
  difficulty: string
  onUpdate: (patch: Partial<ArcadeGame>) => void
  onAddRun: (run: Omit<Run, 'id'>) => void
  onUpdateRun: (runId: string, patch: Partial<Run>) => void
  onRemoveRun: (runId: string) => void
  /** Game page: open the full run form for this cell. */
  onLogRun?: () => void
  /** Chart page: go to the game. */
  onOpenGame?: () => void
  onClose: () => void
}

const MARKS: { flag: RunFlag; label: string }[] = [
  { flag: 'no-vertical', label: 'No vertical movement' },
  { flag: 'no-focus', label: 'No focus' },
  { flag: 'pacifist', label: 'Pacifist' },
  { flag: 'unique', label: 'Game-specific limitation' },
]
const COUNTS: { key: 'startLives' | 'misses' | 'bombs'; label: string }[] = [
  { key: 'startLives', label: 'Starting lives' },
  { key: 'misses', label: 'Misses' },
  { key: 'bombs', label: 'Bombs used' },
]

export default function ArcadeCellPanel(props: Props) {
  const { game, character, difficulty, onUpdate, onAddRun, onUpdateRun, onRemoveRun, onLogRun, onOpenGame, onClose } = props
  const grid = game.grid
  if (!grid) return null
  const key = cellKey(character, difficulty)
  const cell = cellView(game, character, difficulty)
  const run = cell.run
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
  // Writes to the cell's best run, or starts a 1cc run for it.
  const write = (patch: Partial<Run>) => {
    if (run) onUpdateRun(run.id, patch)
    else onAddRun({ date: new Date().toISOString().slice(0, 10), character, difficulty, ...patch, flags: patch.flags ?? ['1cc'] })
  }
  const setCleared = (on: boolean) => {
    if (on) { write({}); return }
    const detailed = cell.runs.some((r) => r.score != null || r.notes)
    if (cell.runs.length > 1 || detailed) {
      if (!window.confirm(plural(cell.runs.length, 'Remove the {n} run in this cell?', 'Remove the {n} runs in this cell?'))) return
    }
    cell.runs.forEach((r) => onRemoveRun(r.id))
  }
  const toggleFlag = (flag: RunFlag) => {
    const flags = run?.flags ?? ['1cc']
    write({ flags: flags.includes(flag) ? flags.filter((f) => f !== flag) : [...flags, flag] })
  }

  return (
    <div className="arcade-cell-panel">
      <div className="arcade-cell-panel-head">
        <span className="arcade-mini-dot" style={{ background: game.color ?? 'var(--accent)' }} />
        <strong>{game.abbreviation || game.title} · {character} · {difficulty}</strong>
        <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
      </div>
      <label className="arcade-cell-check">
        <input type="checkbox" checked={!cell.off} onChange={(e) => setOff(!e.target.checked)} />
        {t('This combination exists in the game')}
      </label>
      {!cell.off && (
        <>
          <label className="arcade-cell-check strong">
            <input type="checkbox" checked={cell.cleared} onChange={(e) => setCleared(e.target.checked)} />
            {t('Cleared')}
          </label>
          <div className="arcade-cell-marks">
            {MARKS.map((m) => (
              <label key={m.flag} className="arcade-cell-check">
                <input type="checkbox" checked={!!run?.flags.includes(m.flag)} onChange={() => toggleFlag(m.flag)} />
                {t(m.label)}
              </label>
            ))}
          </div>
          <div className="arcade-cell-counts">
            {COUNTS.map((c) => (
              <label key={c.key}>
                {t(c.label)}
                <select value={run?.[c.key] ?? ''} onChange={(e) => write({ [c.key]: e.target.value === '' ? undefined : Number(e.target.value) })}>
                  <option value="">—</option>
                  {Array.from({ length: 10 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            ))}
          </div>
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
          {cell.runs.length > 0 && (
            <ul className="arcade-cell-runs">
              {cell.runs.map((r) => (
                <li key={r.id}>
                  <span>{r.date}</span>
                  {r.score != null && <span>{r.score.toLocaleString(locale())}</span>}
                  {r.misses != null && <span>{plural(r.misses, '{n} miss', '{n} misses')}</span>}
                  {r.bombs != null && <span>{plural(r.bombs, '{n} bomb', '{n} bombs')}</span>}
                  {r.flags.map((f) => <span key={f} className="arcade-flag-tag">{RUN_FLAG_OPTIONS.find((o) => o.value === f)?.short ?? f}</span>)}
                  <RunVideo url={r.videoUrl} onSave={(url) => onUpdateRun(r.id, { videoUrl: url })} />
                </li>
              ))}
            </ul>
          )}
          <div className="arcade-cell-actions">
            {onLogRun && <button type="button" className="add-btn" onClick={onLogRun}>{t('+ Log a run here')}</button>}
            {onOpenGame && <button type="button" className="secondary-btn compact" onClick={onOpenGame}>{t('Open game')}</button>}
          </div>
        </>
      )}
    </div>
  )
}
