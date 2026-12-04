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
import { thumbSrc } from '../types'
import ArcadeGameDetail from './ArcadeGameDetail'
import ArcadeMiniGrid from './ArcadeMiniGrid'
import { boardProgress, sortGames, type ArcadeSort } from './cells'
import ArcadeCellPanel from './ArcadeCellPanel'
import { cellKey } from '../types/arcade'
import NewGameModal from './NewGameModal'
import ArcadeExportModal from './ArcadeExportModal'
import { locale, plural, t } from '../i18n'

type Filter = 'all' | 'grid' | 'score'
type Look = 'cards' | 'tables'
const LOOK_KEY = 'omnio.arcadeView'

function readLook(): Look {
  try { return localStorage.getItem(LOOK_KEY) === 'tables' ? 'tables' : 'cards' } catch { return 'cards' }
}

const SORT_KEY = 'omnio.arcadeSort'
const SORTS: { value: ArcadeSort; label: string }[] = [
  { value: 'number', label: 'Number in the series' },
  { value: 'release', label: 'Release date' },
  { value: 'title', label: 'Title' },
  { value: 'added', label: 'Date added' },
]
function readSort(): ArcadeSort {
  try { const v = localStorage.getItem(SORT_KEY); return SORTS.some((x) => x.value === v) ? v as ArcadeSort : 'number' } catch { return 'number' }
}

// The chart page's switches, like the 1cc chart sheets have.
interface ChartOptions { extra: boolean; easy: boolean; legend: boolean; short: boolean; group: boolean }
const CHART_KEY = 'omnio.arcadeChart'
function readChart(): ChartOptions {
  const base: ChartOptions = { extra: true, easy: true, legend: true, short: false, group: false }
  try { return { ...base, ...JSON.parse(localStorage.getItem(CHART_KEY) ?? '{}') } } catch { return base }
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
  const [sort, setSort] = useState<ArcadeSort>(readSort)
  const chooseSort = (v: ArcadeSort) => {
    setSort(v)
    try { localStorage.setItem(SORT_KEY, v) } catch { /* not remembered */ }
  }
  const [chart, setChart] = useState<ChartOptions>(readChart)
  const setChartOption = (key: keyof ChartOptions, on: boolean) => setChart((c) => {
    const next = { ...c, [key]: on }
    try { localStorage.setItem(CHART_KEY, JSON.stringify(next)) } catch { /* not remembered */ }
    return next
  })
  const [cellSel, setCellSel] = useState<{ gameId: string; character: string; difficulty: string } | null>(null)

  const selected = games.find((g) => g.id === selectedId) ?? null
  const query = search.trim().toLowerCase()

  const { chartGames, extraGames, scoreGames, gridCount, scoreCount } = useMemo(() => {
    const chart: ArcadeGame[] = []
    const extra: ArcadeGame[] = []
    const score: ArcadeGame[] = []
    let grids = 0
    let scores = 0
    for (const g of sortGames(games, sort)) {
      if (g.type === 'score') scores++
      else grids++
      if (query && !g.title.toLowerCase().includes(query) && !(g.abbreviation ?? '').toLowerCase().includes(query)) continue
      if (g.type === 'score') { if (filter !== 'grid') score.push(g); continue }
      if (filter === 'score') continue
      if (g.section === 'extra') extra.push(g)
      else chart.push(g)
    }
    return { chartGames: chart, extraGames: extra, scoreGames: score, gridCount: grids, scoreCount: scores }
  }, [games, filter, query, sort])

  const franchises = useMemo(() => Array.from(new Set(games.map((g) => g.franchise?.trim()).filter((f): f is string => !!f))).sort((a, b) => a.localeCompare(b)), [games])
  // With "Group by franchise" on, each franchise gets its own block,
  // alphabetically, games inside in the chosen order; games without a
  // franchise go last.
  const byFranchise = (list: ArcadeGame[]): { name: string; games: ArcadeGame[] }[] => {
    if (!chart.group) return [{ name: '', games: list }]
    const out = new Map<string, ArcadeGame[]>()
    for (const g of list) {
      const k = g.franchise?.trim() || ''
      out.set(k, [...(out.get(k) ?? []), g])
    }
    const named = [...out.entries()].filter(([k]) => k).sort(([x], [y]) => x.localeCompare(y, undefined, { sensitivity: 'base' }))
    const none = out.get('')
    return [...named.map(([name, games]) => ({ name, games })), ...(none ? [{ name: '', games: none }] : [])]
  }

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
          <select className="arcade-sort" value={sort} onChange={(e) => chooseSort(e.target.value as ArcadeSort)} aria-label={t('Order')} title={t('Order')}>
            {SORTS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
          </select>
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
  }, [selected, games.length, gridCount, scoreCount, filter, search, look, sort, setPageMeta])

  if (selected) {
    return (
      <ArcadeGameDetail
        game={selected}
        onUpdate={(patch) => onUpdate(selected.id, patch)}
        onAddRun={(run) => onAddRun(selected.id, run)}
        onRemoveRun={(rid) => onRemoveRun(selected.id, rid)}
        onUpdateRun={(rid, patch) => onUpdateRun(selected.id, rid, patch)}
        sgdbApiKey={sgdbApiKey}
        franchises={franchises}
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
      {games.length > 0 && (
        <div className="arcade-chart-options">
          {([
            ['group', t('Group by franchise'), true],
            ['extra', t('Show Extra games'), look === 'tables' && gridCount > 0],
            ['easy', t('Show Easy rows'), look === 'tables' && gridCount > 0],
            ['legend', t('Show the legend'), look === 'tables' && gridCount > 0],
            ['short', t('Short row names (X, L, H, N)'), look === 'tables' && gridCount > 0],
          ] as [keyof ChartOptions, string, boolean][]).filter(([, , shown]) => shown).map(([key, label]) => (
            <label key={key} className="arcade-check">
              <input type="checkbox" checked={chart[key]} onChange={(e) => setChartOption(key, e.target.checked)} />
              {label}
            </label>
          ))}
          {look === 'tables' && gridCount > 0 && <span className="arcade-chart-hint">{t('Click a cell to mark it.')}</span>}
        </div>
      )}
      {look === 'tables' && chart.legend && gridCount > 0 && filter !== 'score' && (
        <div className="arcade-legend">
          <span className="arcade-legend-title">{t('Rows')}</span>
          <span className="arcade-legend-row"><b>X</b> {t('Extra')}</span>
          <span className="arcade-legend-row"><b>P</b> {t('Phantasm')}</span>
          <span className="arcade-legend-row"><b>L</b> {t('Lunatic')}</span>
          <span className="arcade-legend-row"><b>H</b> {t('Hard')}</span>
          <span className="arcade-legend-row"><b>N</b> {t('Normal')}</span>
          <span className="arcade-legend-row"><b>E</b> {t('Easy')}</span>
          <span className="arcade-legend-row"><b>A / B</b> {t('Final A / Final B route')}</span>
          <span className="arcade-legend-break" />
          <span className="arcade-legend-title">{t('Cells')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell cleared" />{' '}{t('Cleared')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell"><span className="cell-top"><span>1</span><span>2</span><span>3</span></span></span>{' '}{t('Misses · bombs · starting lives')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell"><span className="cell-nv" /></span>{' '}{t('No vertical movement')}</span>
          <span className="arcade-legend-row"><span className="arcade-mini-cell"><span className="cell-bottom"><span>F</span><span>P</span><span>U</span></span></span>{' '}{t('F no focus · P pacifist · U game-specific limit')}</span>
          <span className="arcade-legend-row"><span className="arcade-legend-gap" />{' '}{t('Blank: not in that game')}</span>
          <span className="arcade-credit">
            {t('Grid layout adapted from')}{' '}
            <a
              href="https://github.com/doopu/1ccTracker"
              onClick={(e) => { e.preventDefault(); window.ipcRenderer.invoke('updates:open-url', 'https://github.com/doopu/1ccTracker') }}
            >{t('doopu/1ccTracker')}</a>
          </span>
        </div>
      )}
      {games.length === 0 ? (
        <div className="arcade-empty">
          <p>{t('No arcade games yet.')}</p>
          <p className="hint">{t('Click')}{' '}<b>{t('+ Add game')}</b>{' '}{t('to create one. Choose')}{' '}<b>{t('Grid')}</b>{' '}{t('for a character × difficulty clear tracker, or')}{' '}<b>{t('Score log')}</b>{' '}{t('for a simple high-score list.')}</p>
        </div>
      ) : nothingShown && (
        <div className="arcade-empty"><p>{t('No games match this view.')}</p></div>
      )}

      {look === 'cards' && !nothingShown && byFranchise(sortGames([...chartGames, ...extraGames, ...scoreGames], sort)).map((group) => (
        <section key={group.name || '-'} className="arcade-block">
          {chart.group && <h2 className="arcade-block-title">{group.name || t('No franchise')}<span className="arcade-block-count">{group.games.length}</span></h2>}
          <div className="arcade-cards">
            {group.games.map((g) => {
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
                    {art ? <img src={thumbSrc(art)} alt="" loading="lazy" /> : <span>{(g.abbreviation || g.title).slice(0, 4)}</span>}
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
        </section>
      ))}



      {look === 'tables' && (() => {
        const grid = (g: ArcadeGame) => (
          <ArcadeMiniGrid
              key={g.id}
              game={g}
              hideEasy={!chart.easy}
              shortRows={chart.short}
              selected={cellSel?.gameId === g.id ? cellKey(cellSel.character, cellSel.difficulty) : undefined}
              onOpen={() => setSelectedId(g.id)}
              onCellClick={(character, difficulty) => setCellSel({ gameId: g.id, character, difficulty })}
            />
        )
        const scores = (list: ArcadeGame[]) => (
          <div className="arcade-score-flow">
            {list.map((g) => {
              const pb = bestScore(g.runs)
              const has1cc = g.runs.some((r) => r.flags.includes('1cc'))
              return (
                <button key={g.id} type="button" className="arcade-score-card" onClick={() => setSelectedId(g.id)}>
                  <div className="arcade-score-art">
                    {g.logo ? <img src={thumbSrc(g.logo)} alt="" /> : <span>{(g.abbreviation || g.title).slice(0, 3)}</span>}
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
        )
        const all = [...chartGames, ...(chart.extra ? extraGames : []), ...scoreGames]
        return byFranchise(all).map((group) => {
          const main = group.games.filter((g) => g.type === 'grid' && g.section !== 'extra')
          const extra = group.games.filter((g) => g.type === 'grid' && g.section === 'extra')
          const logs = group.games.filter((g) => g.type === 'score')
          const sub = chart.group
          return (
            <section key={group.name || '-'} className={sub ? 'arcade-block arcade-franchise' : 'arcade-block-list'}>
              {sub && <h2 className="arcade-franchise-title">{group.name || t('No franchise')}<span className="arcade-block-count">{group.games.length}</span></h2>}
              {main.length > 0 && (
                <div className="arcade-block">
                  <h3 className="arcade-block-title">{t('Chart')}<span className="arcade-block-count">{main.length}</span></h3>
                  <div className="arcade-chart-flow">{main.map(grid)}</div>
                </div>
              )}
              {extra.length > 0 && (
                <div className="arcade-block">
                  <h3 className="arcade-block-title">{t('Extra')}<span className="arcade-block-count">{extra.length}</span></h3>
                  <div className="arcade-chart-flow">{extra.map(grid)}</div>
                </div>
              )}
              {logs.length > 0 && (
                <div className="arcade-block">
                  <h3 className="arcade-block-title">{t('Score logs')}<span className="arcade-block-count">{logs.length}</span></h3>
                  {scores(logs)}
                </div>
              )}
            </section>
          )
        })
      })()}

      {look === 'tables' && cellSel && (() => {
        const g = games.find((x) => x.id === cellSel.gameId)
        if (!g) return null
        return (
          <div className="arcade-cell-float">
            <ArcadeCellPanel
              game={g}
              character={cellSel.character}
              difficulty={cellSel.difficulty}
              onUpdate={(patch) => onUpdate(g.id, patch)}
              onAddRun={(run) => onAddRun(g.id, run)}
              onUpdateRun={(rid, patch) => onUpdateRun(g.id, rid, patch)}
              onRemoveRun={(rid) => onRemoveRun(g.id, rid)}
              onOpenGame={() => { setCellSel(null); setSelectedId(g.id) }}
              onClose={() => setCellSel(null)}
            />
          </div>
        )
      })()}
      {exportOpen && <ArcadeExportModal games={games} onClose={() => setExportOpen(false)} />}
      {newOpen && <NewGameModal existing={games} onCreate={onCreate} onClose={() => setNewOpen(false)} />}
    </div>
  )
}
