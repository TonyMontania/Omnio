// Fetch metadata → speedrun.com for games: the player's personal bests,
// the game closest to the title first, ticked runs added on Done.

import { useEffect, useState } from 'react'
import type { SpeedrunRecord } from '../../types/entities'
import { t } from '../../i18n'
import { formatDay } from '../../utils/format'
import { isTauriHost } from '../../utils/ipc-shim'
import { fetchPersonalBests, formatRunTime, groupByGame, mergeRuns, type SpeedrunGame } from '../../utils/speedruns'
import FetchWindow from './FetchWindow'
import FetchErrorNote from '../../components/FetchErrorNote'

interface Props {
  gameTitle: string
  runs: SpeedrunRecord[]
  onRuns: (next: SpeedrunRecord[]) => void
  user?: string
  onClose: () => void
}

export default function SpeedrunFetcher({ gameTitle, runs, onRuns, user, onClose }: Props) {
  const desktop = isTauriHost()
  const account = user?.trim() ?? ''
  const [games, setGames] = useState<SpeedrunGame[] | null>(null)
  const [gameId, setGameId] = useState('')
  const [error, setError] = useState('')
  const [unknownUser, setUnknownUser] = useState(false)
  const [ticked, setTicked] = useState<Set<string>>(new Set())

  const have = new Set(runs.map((r) => r.id))
  const byCategory = new Map(runs.map((r) => [r.category, r]))

  const tickNew = (game: SpeedrunGame | undefined) =>
    setTicked(new Set((game?.runs ?? []).filter((r) => !have.has(r.id)).map((r) => r.id)))

  useEffect(() => {
    if (!desktop || !account) return
    let alive = true
    fetchPersonalBests(account)
      .then((pbs) => {
        if (!alive) return
        const found = groupByGame(pbs, gameTitle)
        setGames(found)
        setGameId(found[0]?.id ?? '')
        tickNew(found[0])
      })
      .catch((e) => {
        if (!alive) return
        const msg = e instanceof Error ? e.message : String(e)
        // A missing user gets its own line; anything else is explained below.
        setError(msg === 'no-user' ? t('speedrun.com has no user called {user}.', { user: account }) : msg)
        setUnknownUser(msg === 'no-user')
      })
    return () => { alive = false }
    // Looked up once, when the window opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const game = games?.find((g) => g.id === gameId)
  const toggle = (id: string) => setTicked((prev) => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  const done = () => {
    const chosen = (game?.runs ?? []).filter((r) => ticked.has(r.id))
    if (chosen.length > 0) onRuns(mergeRuns(runs, chosen))
    onClose()
  }

  return (
    <FetchWindow title={gameTitle.trim() ? `speedrun.com · ${gameTitle.trim()}` : 'speedrun.com'} onClose={onClose} onDone={done}>
      {!desktop ? <p className="hint">{t('Your personal bests come from speedrun.com in the desktop app.')}</p>
        : !account ? <p className="hint">{t('Add your speedrun.com username in Settings → Integrations to bring over your personal bests.')}</p>
        : error ? (unknownUser ? <p className="hint" style={{ color: 'var(--danger)' }}>{error}</p> : <FetchErrorNote error={error} source="speedrun.com" />)
        : !games ? <p className="hint">{t('Looking up…')}</p>
        : games.length === 0 ? <p className="hint">{t('{user} has no runs on speedrun.com yet.', { user: account })}</p>
        : (
          <>
            <p className="hint">{t('Your personal bests as {user}.', { user: account })}</p>
            {games.length > 1 && (
              <div className="fetch-search-row">
                <select value={gameId} onChange={(e) => { setGameId(e.target.value); tickNew(games.find((g) => g.id === e.target.value)) }} aria-label={t('Game on speedrun.com')}>
                  {games.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.runs.length})</option>)}
                </select>
              </div>
            )}
            <ul className="fetch-pick-list">
              {(game?.runs ?? []).map((r) => {
                const already = have.has(r.id)
                const replaces = !already ? byCategory.get(r.category) : undefined
                return (
                  <li key={r.id}>
                    <label className={already ? 'is-done' : ''}>
                      <input type="checkbox" checked={already || ticked.has(r.id)} disabled={already} onChange={() => toggle(r.id)} />
                      <span className="fetch-pick-main">{r.category}</span>
                      <span className="fetch-pick-meta">
                        {[
                          formatRunTime(r.seconds),
                          r.place != null ? t('Place {n}', { n: r.place }) : null,
                          r.date ? formatDay(r.date) : null,
                          already ? t('Already added') : replaces ? t('Replaces {time}', { time: formatRunTime(replaces.seconds) }) : null,
                        ].filter(Boolean).join(' · ')}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </>
        )}
    </FetchWindow>
  )
}
