// Extras → Gacha: pity tracking for gacha games. The top bar lists the
// games as chips; the page shows the chosen game's banners with their
// pity, the top pulls so far and the full log, where any entry can be
// removed to fix a mistake.

import { useEffect, useMemo, useState } from 'react'
import type { PluginPageMeta } from '../plugins/registry'
import type { GachaGame, GachaPull } from '../types/gacha'
import { DownloadIcon, GachaIcon, PencilIcon, TrashIcon, XIcon } from '../icons'
import { locale, plural, t } from '../i18n'
import GachaBannerCard from './GachaBannerCard'
import GachaEditModal from './GachaEditModal'
import GachaRoster from './GachaRoster'
import { buildRoster, unitKey } from './roster'
import { fetchPortraits, wikiOf, withPortraits } from './wikiImages'
import GachaImportModal from './GachaImportModal'
import { HISTORY_SOURCES } from './historyImport'
import { GACHA_PRESETS, newGachaGame } from './presets'
import { pityOf } from './pity'
import { assetSrc } from '../types'

interface Props {
  games: GachaGame[]
  setPageMeta: (meta: PluginPageMeta | null) => void
  onCreate: (game: GachaGame) => void
  /** A patch, or a function of the latest copy of the game that returns one. */
  onUpdate: (gameId: string, patch: Partial<GachaGame> | ((game: GachaGame) => Partial<GachaGame>)) => void
  onDelete: (gameId: string) => void
}

const SELECTED_KEY = 'omnio.gachaGame'
const TAB_KEY = 'omnio.gachaTab'
type Tab = 'banners' | 'roster'

function NewGameModal({ onCreate, onClose }: { onCreate: (g: GachaGame) => void; onClose: () => void }) {
  const [preset, setPreset] = useState<string | null>(GACHA_PRESETS[0].id)
  const [title, setTitle] = useState('')
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel gacha-new-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('New gacha game')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body arcade-new-form">
          <div className="gacha-presets">
            {GACHA_PRESETS.map((p) => (
              <button key={p.id} type="button" className={preset === p.id ? 'gacha-preset on' : 'gacha-preset'} onClick={() => setPreset(p.id)}>
                <span className="gacha-dot" style={{ background: p.color }} />
                <strong>{p.title}</strong>
                <small>{p.banners.map((b) => t(b.name)).join(' · ')}</small>
              </button>
            ))}
            <button type="button" className={preset === null ? 'gacha-preset on' : 'gacha-preset'} onClick={() => setPreset(null)}>
              <span className="gacha-dot" />
              <strong>{t('Other game')}</strong>
              <small>{t('One banner to start; add the rest in Edit game.')}</small>
            </button>
          </div>
          <div className="field-group">
            <label>{preset ? t('Name (optional)') : t('Name')}</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={GACHA_PRESETS.find((p) => p.id === preset)?.title ?? t('e.g. Blue Archive')} />
          </div>
          <p className="hint">{t('Pity numbers come from each game\'s published rates and can be changed per banner.')}</p>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" disabled={!preset && !title.trim()} onClick={() => { onCreate(newGachaGame(preset, title)); onClose() }}>{t('Create')}</button>
        </div>
      </div>
    </div>
  )
}

function describe(p: GachaPull, top: number): string {
  if (p.bannerStart) return t('New run of the banner')
  if (p.baseline) return p.guaranteed ? t('Starting point: pity {n}, next one guaranteed', { n: p.count }) : t('Starting point: pity {n}', { n: p.count })
  if (p.rarity > 0) {
    const r = `${p.rarity}★`
    const what = p.name ? `${r} ${p.name}` : r
    return p.rarity >= top && p.lostFiftyFifty ? `${what} · ${t('lost the 50/50')}` : what
  }
  return plural(p.count, '{n} pull', '{n} pulls')
}

export default function GachaView({ games, setPageMeta, onCreate, onUpdate, onDelete }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(() => { try { return localStorage.getItem(SELECTED_KEY) } catch { return null } })
  const [newOpen, setNewOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [showLog, setShowLog] = useState(false)
  const [tab, setTab] = useState<Tab>(() => { try { return localStorage.getItem(TAB_KEY) === 'roster' ? 'roster' : 'banners' } catch { return 'banners' } })
  const chooseTab = (v: Tab) => { setTab(v); try { localStorage.setItem(TAB_KEY, v) } catch { /* not remembered */ } }
  const game = games.find((g) => g.id === selectedId) ?? games[0] ?? null
  const choose = (id: string) => {
    setSelectedId(id)
    try { localStorage.setItem(SELECTED_KEY, id) } catch { /* not remembered */ }
  }

  useEffect(() => {
    setPageMeta({
      icon: <GachaIcon />,
      title: t('Gacha'),
      count: { n: games.length, unit: games.length === 1 ? 'game' : 'games' },
      chips: games.map((g) => ({ key: g.id, label: g.title, count: g.pulls.reduce((n, p) => n + (p.baseline ? 0 : p.count), 0), active: g.id === game?.id, onClick: () => choose(g.id) })),
      actions: (
        <div className="ctl">
          <button type="button" className="add-btn" onClick={() => setNewOpen(true)}>{t('+ Add game')}</button>
        </div>
      ),
    })
  }, [games, game?.id, setPageMeta])

  const states = useMemo(() => (game ? game.banners.map((b) => ({ banner: b, state: pityOf(game, b) })) : []), [game])
  // Suggested when logging a pull: everything on the roster.
  const names = useMemo(() => (game ? buildRoster(game).map((e) => e.name).sort((a, b) => a.localeCompare(b)) : []), [game])
  const bannerName = (id: string) => t(game?.banners.find((b) => b.id === id)?.name ?? '?')
  const topOf = (id: string) => game?.banners.find((b) => b.id === id)?.topRarity ?? 5

  const log = (bannerId: string, pull: Omit<GachaPull, 'id' | 'bannerId' | 'createdAt'>) => {
    if (!game) return
    const next: GachaGame = { ...game, pulls: [...game.pulls, { ...pull, id: crypto.randomUUID(), bannerId, createdAt: Date.now() }] }
    onUpdate(game.id, { pulls: next.pulls })
    // A name with no portrait yet gets one from the wiki in the background.
    const wiki = wikiOf(game)
    const key = pull.name ? unitKey(pull.name) : ''
    if (!wiki || !key || pull.rarity <= 0) return
    const entry = buildRoster(next).find((e) => e.key === key)
    if (!entry || entry.unit?.portrait) return
    void fetchPortraits(wiki, [entry]).then(({ found }) => {
      if (found.length > 0) onUpdate(game.id, (g) => ({ units: withPortraits(g, buildRoster(g), found) }))
    })
  }
  const removePull = (id: string) => { if (game) onUpdate(game.id, { pulls: game.pulls.filter((p) => p.id !== id) }) }

  if (!game) {
    return (
      <div className="content-scroll gacha-view">
        <div className="arcade-empty">
          <p>{t('No gacha games yet.')}</p>
          <p className="hint">{t('Add one to keep count of your pity on each banner, whether your next top pull is guaranteed, and every top pull you got.')}</p>
          <button type="button" className="add-btn" onClick={() => setNewOpen(true)}>{t('+ Add game')}</button>
        </div>
        {newOpen && <NewGameModal onCreate={(g) => { onCreate(g); choose(g.id) }} onClose={() => setNewOpen(false)} />}
      </div>
    )
  }

  const tops = states
    .flatMap(({ banner, state }) => state.tops.map((x) => ({ ...x, banner })))
    .sort((a, b) => b.pull.createdAt - a.pull.createdAt)
  const entries = [...game.pulls].sort((a, b) => b.createdAt - a.createdAt)
  // 50/50s decided: top pulls on banners that have one, except those the
  // guarantee already decided (the pull right after a lost one).
  const fifty = (() => {
    let won = 0, total = 0
    for (const { banner, state } of states) {
      if (!banner.guarantee) continue
      let guaranteed = false
      for (const x of state.tops) {
        if (!guaranteed) { total++; if (!x.pull.lostFiftyFifty) won++ }
        guaranteed = !!x.pull.lostFiftyFifty
      }
    }
    return { won, total }
  })()

  return (
    <div className="content-scroll gacha-view">
      <header className="gacha-head">
        {game.cover
          ? <img className="gacha-head-cover" src={assetSrc(game.cover)} alt="" />
          : <span className="gacha-dot big" style={{ background: game.color ?? 'var(--accent)' }} />}
        <h2>{game.title}</h2>
        <div className="seg gacha-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'banners'} className={tab === 'banners' ? 'on' : ''} onClick={() => chooseTab('banners')}>{t('Banners')}</button>
          <button type="button" role="tab" aria-selected={tab === 'roster'} className={tab === 'roster' ? 'on' : ''} onClick={() => chooseTab('roster')}>{t('Roster')}</button>
        </div>
        <div className="gacha-head-actions">
          {HISTORY_SOURCES[game.preset ?? ''] && (
            <button type="button" className="secondary-btn compact" onClick={() => setImportOpen(true)}><DownloadIcon size={13} />{t('Import history')}</button>
          )}
          <button type="button" className="secondary-btn compact" onClick={() => setEditOpen(true)}><PencilIcon size={13} />{t('Edit game')}</button>
          <button type="button" className="icon-btn" aria-label={t('Delete game')} title={t('Delete game')} onClick={() => {
            if (window.confirm(t('Delete "{title}" and everything logged in it?', { title: game.title }))) onDelete(game.id)
          }}><TrashIcon /></button>
        </div>
      </header>

      {tab === 'roster' && <GachaRoster game={game} onUpdate={(patch) => onUpdate(game.id, patch)} />}
      {tab === 'banners' && (
        <>
      <div className="gacha-banners">
        {states.map(({ banner, state }) => (
          <GachaBannerCard key={banner.id} banner={banner} state={state} names={names} onLog={(p) => log(banner.id, p)} />
        ))}
      </div>

      <section className="gacha-section">
        <div className="gacha-section-head">
          <h3 className="arcade-block-title">{t('Top pulls')}<span className="arcade-block-count">{tops.length}</span></h3>
          {fifty.total > 0 && <span className="gacha-chip muted">{t('50/50: won {won} of {total}', fifty)}</span>}
        </div>
        {tops.length === 0 ? (
          <p className="hint">{t('Your top pulls show up here with the pity they came at.')}</p>
        ) : (
          <table className="gacha-table">
            <thead>
              <tr><th>{t('Date')}</th><th>{t('Banner')}</th><th>{t('Name')}</th><th>{t('Pity')}</th><th>{t('50/50')}</th></tr>
            </thead>
            <tbody>
              {tops.map(({ pull, at, banner }) => (
                <tr key={pull.id}>
                  <td>{new Date(pull.date + 'T00:00').toLocaleDateString(locale())}</td>
                  <td>{t(banner.name)}</td>
                  <td>{pull.name || '—'}</td>
                  <td><span className={banner.softPity && at < banner.softPity ? 'gacha-pity-tag early' : 'gacha-pity-tag'}>{at}</span></td>
                  <td>{banner.guarantee ? (pull.lostFiftyFifty ? t('Lost') : t('Won')) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="gacha-section">
        <button type="button" className="gacha-link" onClick={() => setShowLog((v) => !v)}>
          {showLog ? t('Hide the full log') : t('Show the full log ({n})', { n: entries.length })}
        </button>
        {showLog && (
          <ul className="gacha-log">
            {entries.map((p) => (
              <li key={p.id}>
                <span className="gacha-log-date">{new Date(p.date + 'T00:00').toLocaleDateString(locale())}</span>
                <span className="gacha-log-banner">{bannerName(p.bannerId)}</span>
                <span className={p.rarity >= topOf(p.bannerId) ? 'gacha-log-what top' : 'gacha-log-what'}>{describe(p, topOf(p.bannerId))}</span>
                <button type="button" className="icon-btn" aria-label={t('Remove')} title={t('Remove')} onClick={() => removePull(p.id)}><XIcon size={13} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

        </>
      )}

      {newOpen && <NewGameModal onCreate={(g) => { onCreate(g); choose(g.id) }} onClose={() => setNewOpen(false)} />}
      {importOpen && <GachaImportModal game={game} onApply={(fn) => onUpdate(game.id, fn)} onClose={() => setImportOpen(false)} />}
      {editOpen && <GachaEditModal game={game} onSave={(patch) => onUpdate(game.id, patch)} onClose={() => setEditOpen(false)} />}
    </div>
  )
}
