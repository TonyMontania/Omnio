// Top-level Arcade view, in two looks the user switches between: cards
// with each game's cover, like the Games library (grid games show how
// much of their board is cleared), or the doopu-style tables, with grid
// games as mini charts and score logs as small cards. The top bar
// (title, filters, search, + Add game) is published through setPageMeta
// like the library pages. A selected game routes to the detail view.

import { useEffect, useMemo, useState } from 'react'
import type { ArcadeGame, Run } from '../types/arcade'
import type { PluginPageMeta } from '../plugins/registry'
import { ArcadeIcon, DownloadIcon, GridIcon, ListIcon } from '../icons'
import { assetSrc } from '../types'
import ArcadeGameDetail from './ArcadeGameDetail'
import ArcadeMiniGrid from './ArcadeMiniGrid'
import { boardProgress } from './cells'
import NewGameModal from './NewGameModal'
import ArcadeExportModal from './ArcadeExportModal'
import { locale, plural, t } from '../i18n'

type Filter = 'all' | 'grid' | 'score'
type Look = 'cards' | 'tables'
const LOOK_KEY = 'omnio.arcadeView'

function readLook(): Look {
  try { return localStorage.getItem(LOOK_KEY) === 'tables' ? 'tables' : 'cards' } catch { return 'cards' }
}

interface Props {
  games: ArcadeGame[]
  setPageMeta: (meta: PluginPageMeta | null) => void
  onCreate: (game: ArcadeGame) => void
  onUpdate: (gameId: string, patch: Partial<ArcadeGame>) => void
  onDelete: (gameId: string) => void
  onAddRun: (gameId: string, run: Omit<Run, 'id'>) => void
  onRemoveRun: (gameId: string, runId: string) => void
  onUpdateRun: (gameId: string, runId: string, patch: Partial<Run>) => void
  sgdbApiKey?: string
}

function bestScore(runs: Run[]): number | undefined {
  let s: number | undefined
  for (const r of runs) if (r.score !== undefined && (s === undefined || r.score > s)) s = r.score
  return s
}

export default function ArcadeView(props: Props) {
  const { games, setPageMeta, onCreate, onUpdate, onDelete, onAddRun, onRemoveRun, onUpdateRun, sgdbApiKey } = props
  const [look, setLook] = useState<Look>(readLook)
  const chooseLook = (v: Look) => {
    setLook(v)
    try { localStorage.setItem(LOOK_KEY, v) } catch { /* not remembered */ }
  }
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')

  const selected = games.find((g) => g.id === selectedId) ?? null
  const query = search.trim().toLowerCase()

  const { chartGames, extraGames, scoreGames, gridCount, scoreCount } = useMemo(() => {
    const chart: ArcadeGame[] = []
    const extra: ArcadeGame[] = []
    const score: ArcadeGame[] = []
    let grids = 0
    let scores = 0
    for (const g of games) {
      if (g.type === 'score') scores++
      else grids++
      if (query && !g.title.toLowerCase().includes(query) && !(g.abbreviation ?? '').toLowerCase().includes(query)) continue
      if (g.type === 'score') { if (filter !== 'grid') score.push(g); continue }
      if (filter === 'score') continue
      if (g.section === 'extra') extra.push(g)
      else chart.push(g)
    }
    const byCreated = (a: ArcadeGame, b: ArcadeGame) => a.createdAt - b.createdAt
    chart.sort(byCreated); extra.sort(byCreated); score.sort(byCreated)
    return { chartGames: chart, extraGames: extra, scoreGames: score, gridCount: grids, scoreCount: scores }
  }, [games, filter, query])

  useEffect(() => {
    if (selected) {
      setPageMeta({ icon: <ArcadeIcon />, title: t('Arcade'), onBack: () => setSelectedId(null) })
      return
    }
    setPageMeta({
      icon: <ArcadeIcon />,
      title: t('Arcade'),
      count: { n: games.length, unit: games.length === 1 ? 'game' : 'games' },
      chips: [
        { key: 'all', label: t('All'), count: games.length, active: filter === 'all', onClick: () => setFilter('all') },
        { key: 'grid', label: t('Grids'), count: gridCount, active: filter === 'grid', onClick: () => setFilter('grid') },
        { key: 'score', label: t('Score logs'), count: scoreCount, active: filter === 'score', onClick: () => setFilter('score') },
      ],
      actions: (
        <div className="ctl">
          <label className="search-box">
            <span aria-hidden>⌕</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('Search games')} aria-label={t('Search games')} />
            {search && <button type="button" aria-label={t('Clear search')} onClick={() => setSearch('')}>×</button>}
          </label>
          <div className="seg" role="tablist" aria-label={t('View')}>
            <button type="button" role="tab" aria-selected={look === 'cards'} className={look === 'cards' ? 'on' : ''} onClick={() => chooseLook('cards')} title={t('Cards')}><GridIcon size={14} /></button>
            <button type="button" role="tab" aria-selected={look === 'tables'} className={look === 'tables' ? 'on' : ''} onClick={() => chooseLook('tables')} title={t('Tables')}><ListIcon size={14} /></button>
          </div>
          {gridCount > 0 && <button type="button" className="secondary-btn compact" onClick={() => setExportOpen(true)} title={t('Save the chart as an image')}><DownloadIcon size={13} />{t('Image')}</button>}
          <button type="button" className="add-btn" onClick={() => setNewOpen(true)}>{t('+ Add game')}</button>
        </div>
      ),
    })
    // chooseLook only writes state and storage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, games.length, gridCount, scoreCount, filter, search, look, setPageMeta])

  if (selected) {
    return (
      <ArcadeGameDetail
        game={selected}
        onUpdate={(patch) => onUpdate(selected.id, patch)}
        onAddRun={(run) => onAddRun(selected.id, run)}
        onRemoveRun={(rid) => onRemoveRun(selected.id, rid)}
        onUpdateRun={(rid, patch) => onUpdateRun(selected.id, rid, patch)}
        sgdbApiKey={sgdbApiKey}
        onDelete={() => {
          if (!window.confirm(t('Delete "{title}" and its {runs} runs?', { title: selected.title, runs: selected.runs.length }))) return
          onDelete(selected.id)
          setSelectedId(null)
        }}
      />
    )
  }

  const nothingShown = chartGames.length + extraGames.length + scoreGames.length === 0

  return (
    <div className="content-scroll arcade-view">
      {games.length === 0 ? (
        <div className="arcade-empty">
          <p>{t('No arcade games yet.')}</p>
          <p className="hint">{t('Click')}{' '}<b>{t('+ Add game')}</b>{' '}{t('to create one. Choose')}{' '}<b>{t('Grid')}</b>{' '}{t('for a character × difficulty clear tracker, or')}{' '}<b>{t('Score log')}</b>{' '}{t('for a simple high-score list.')}</p>
        </div>
      ) : nothingShown && (
        <div className="arcade-empty"><p>{t('No games match this view.')}</p></div>
      )}

      {look === 'cards' && !nothingShown && (
        <div className="arcade-cards">
          {[...chartGames, ...extraGames, ...scoreGames].sort((a, b) => a.createdAt - b.createdAt).map((g) => {
            const pb = bestScore(g.runs)
            const has1cc = g.runs.some((r) => r.flags.includes('1cc'))
            const board = g.type === 'grid' ? boardProgress(g) : null
            const art = g.cover || g.logo
            const sub = board && board.total > 0
              ? t('{cleared} / {total} cleared', { cleared: board.cleared, total: board.total })
              : plural(g.runs.length, '{n} run', '{n} runs')
            return (
              <button key={g.id} type="button" className="arcade-card" onClick={() => setSelectedId(g.id)}>
                <div className={g.cover ? 'arcade-card-art' : 'arcade-card-art no-cover'}>
                  {art ? <img src={assetSrc(art)} alt="" loading="lazy" /> : <span>{(g.abbreviation || g.title).slice(0, 4)}</span>}
                  <span className="arcade-card-badges">
                    {has1cc && <span className="arcade-badge">1cc</span>}
                    {g.section === 'extra' && <span className="arcade-badge muted">{t('Extra')}</span>}
                  </span>
                  {board && board.total > 0 && (
                    <span className="arcade-card-progress" aria-hidden><span style={{ width: `${Math.round((board.cleared / board.total) * 100)}%` }} /></span>
                  )}
                </div>
                <div className="arcade-card-title">{g.title || t('(untitled)')}</div>
                <div className="arcade-card-sub">
                  {sub}{pb !== undefined && ` · ${t('PB {pb}', { pb: pb.toLocaleString(locale()) })}`}
                </div>
              </button>
            )
          })}
        </div>
      )}

      {look === 'tables' && chartGames.length > 0 && (
        <section className="arcade-block">
          <h2 className="arcade-block-title">{t('Chart')}</h2>
          <div className="arcade-chart-flow">
            {chartGames.map((g) => (
              <ArcadeMiniGrid key={g.id} game={g} onOpen={() => setSelectedId(g.id)} onCellClick={() => setSelectedId(g.id)} />
            ))}
          </div>
        </section>
      )}

      {look === 'tables' && extraGames.length > 0 && (
        <section className="arcade-block">
          <h2 className="arcade-block-title">{t('Extra')}</h2>
          <div className="arcade-chart-flow">
            {extraGames.map((g) => (
              <ArcadeMiniGrid key={g.id} game={g} onOpen={() => setSelectedId(g.id)} onCellClick={() => setSelectedId(g.id)} />
            ))}
          </div>
        </section>
      )}

      {look === 'tables' && scoreGames.length > 0 && (
        <section className="arcade-block">
          <h2 className="arcade-block-title">{t('Score logs')}</h2>
          <div className="arcade-score-flow">
            {scoreGames.map((g) => {
              const pb = bestScore(g.runs)
              const has1cc = g.runs.some((r) => r.flags.includes('1cc'))
              return (
                <button key={g.id} type="button" className="arcade-score-card" onClick={() => setSelectedId(g.id)}>
                  <div className="arcade-score-art">
                    {g.logo ? <img src={assetSrc(g.logo)} alt="" /> : <span>{(g.abbreviation || g.title).slice(0, 3)}</span>}
                    {has1cc && <span className="arcade-badge">1cc</span>}
                  </div>
                  <div className="arcade-score-title">{g.title || t('(untitled)')}</div>
                  <div className="arcade-score-pb">
                    {plural(g.runs.length, 'PB {pb} · {n} run', 'PB {pb} · {n} runs', { pb: pb !== undefined ? pb.toLocaleString(locale()) : '—' })}
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {look === 'tables' && gridCount > 0 && filter !== 'score' && (
        <div className="arcade-legend">
          <span className="arcade-legend-row"><span className="arcade-mini-cell cleared" />{' '}{t('Cleared')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell cleared is-1cc" /> 1cc</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell cleared is-nm" />{' '}{t('No-miss')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell cleared is-nb" />{' '}{t('No-bomb')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell cleared is-ex" />{' '}{t('Extra clear')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell"><span className="cell-top"><span>1</span><span>2</span><span>3</span></span></span>{' '}{t('Misses · bombs · starting lives')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell"><span className="cell-nv" /></span>{' '}{t('No vertical movement')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell"><span className="cell-bottom"><span>F</span><span>P</span><span>U</span></span></span>{' '}{t('F no focus · P pacifist · U game-specific limit')}</span>
          <span className="arcade-credit">
            {t('Grid layout adapted from')}{' '}
            <a
              href="https://github.com/doopu/1ccTracker"
              onClick={(e) => { e.preventDefault(); window.ipcRenderer.invoke('updates:open-url', 'https://github.com/doopu/1ccTracker') }}
            >{t('doopu/1ccTracker')}</a>
          </span>
        </div>
      )}

      {exportOpen && <ArcadeExportModal games={games} onClose={() => setExportOpen(false)} />}
      {newOpen && <NewGameModal existing={games} onCreate={onCreate} onClose={() => setNewOpen(false)} />}
    </div>
  )
}
