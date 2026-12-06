// The player's personal bests for this game, brought over from
// speedrun.com. Read-only rows: the times live on speedrun.com, Omnio
// keeps a copy with a link back.

import { useState } from 'react'
import type { SpeedrunRecord } from '../../types/entities'
import { plural, t } from '../../i18n'
import { formatDay } from '../../utils/format'
import { isTauriHost } from '../../utils/ipc-shim'
import { fetchPersonalBests, formatRunTime, groupByGame, mergeRuns, type SpeedrunGame } from '../../utils/speedruns'

interface Props {
  gameTitle: string
  runs: SpeedrunRecord[]
  onChange: (next: SpeedrunRecord[]) => void
  user?: string
}

export default function SpeedrunsEditor({ gameTitle, runs, onChange, user }: Props) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [games, setGames] = useState<SpeedrunGame[] | null>(null)
  const [pick, setPick] = useState('')
  const desktop = isTauriHost()
  const account = user?.trim() ?? ''

  const load = async () => {
    setBusy(true); setNote('')
    try {
      const found = groupByGame(await fetchPersonalBests(account), gameTitle)
      if (found.length === 0) { setNote(t('{user} has no runs on speedrun.com yet.', { user: account })); return }
      setGames(found)
      setPick(found[0].id)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setNote(msg === 'no-user'
        ? t('speedrun.com has no user called {user}.', { user: account })
        : t("Couldn't reach speedrun.com: {error}", { error: msg }))
    } finally {
      setBusy(false)
    }
  }

  const add = () => {
    const game = games?.find((g) => g.id === pick)
    if (!game) return
    onChange(mergeRuns(runs, game.runs))
    setGames(null)
    setNote(plural(game.runs.length, '{n} run from {game} added.', '{n} runs from {game} added.', { game: game.name }))
  }

  const open = (url: string) => { void window.ipcRenderer.invoke('updates:open-url', url) }

  return (
    <div className="field-group speedruns-editor">
      <label>{t('Speedruns')}</label>
      {runs.length > 0 && (
        <ul className="speedrun-list">
          {runs.map((r) => (
            <li key={r.id} className="speedrun-row">
              <span className="speedrun-category">{r.category}</span>
              <span className="speedrun-time">
                {r.url
                  ? <a href={r.url} onClick={(e) => { e.preventDefault(); open(r.url!) }}>{formatRunTime(r.seconds)}</a>
                  : formatRunTime(r.seconds)}
              </span>
              {r.place != null && <span className="hint">{t('Place {n}', { n: r.place })}</span>}
              {r.date && <span className="hint">{formatDay(r.date)}</span>}
              <button
                type="button"
                className="playthrough-remove"
                onClick={() => onChange(runs.filter((x) => x.id !== r.id))}
                title={t('Remove run')}
                aria-label={t('Remove run')}
              >✕</button>
            </li>
          ))}
        </ul>
      )}

      {!desktop
        ? <p className="hint">{t('Your personal bests come from speedrun.com in the desktop app.')}</p>
        : !account
          ? <p className="hint">{t('Add your speedrun.com username in Settings → Integrations to bring over your personal bests.')}</p>
          : games
            ? (
              <div className="price-watch">
                <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label={t('Game on speedrun.com')}>
                  {games.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.runs.length})</option>)}
                </select>
                <button type="button" className="secondary-btn compact" onClick={add}>{t('Add these runs')}</button>
                <button type="button" className="secondary-btn compact" onClick={() => setGames(null)}>{t('Cancel')}</button>
              </div>
            )
            : (
              <div className="price-watch">
                <button type="button" className="secondary-btn compact" onClick={load} disabled={busy}>
                  {busy ? t('Looking…') : runs.length > 0 ? t('Update from speedrun.com') : t('Import from speedrun.com')}
                </button>
              </div>
            )}
      {note && <p className="hint">{note}</p>}
    </div>
  )
}
