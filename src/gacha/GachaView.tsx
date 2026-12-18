import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { PageMeta } from '../app/pageMeta'
import type { GachaGame, GachaPull } from '../types/gacha'
import { ArrowLeftIcon, CalendarIcon, DownloadIcon, GachaIcon, GridIcon, InsightsIcon, PencilIcon, PlusIcon, StarIcon, TrashIcon, XIcon } from '../icons'
import { locale, plural, t } from '../i18n'
import GachaBannerCard from './GachaBannerCard'
import GachaEditModal from './GachaEditModal'
import GachaGameGrid from './GachaGameGrid'
import GachaRoster from './GachaRoster'
import GachaPlanner from './GachaPlanner'
import GachaCalendar from './GachaCalendar'
import GachaStats from './GachaStats'
import { fiftyFifty } from './stats'
import { buildRoster, raritiesOf, rarityClass, rarityLabel, ROSTER_SORTS, unitKey, type RosterSort } from './roster'
import GachaControls from './GachaControls'
import { loadHidden, NO_FILTERS, saveHidden, walletOf, type GachaField, type RosterFilters } from './fields'
import { fetchPortraits, hasPortraitSource, withPortraits } from './wikiImages'
import GachaImportModal from './GachaImportModal'
import { HISTORY_SOURCES } from './historyImport'
import { GACHA_PRESETS, newGachaGame, presetOf, presetUpdate } from './presets'
import { playerLevelLabel } from './levels'
import { accountIds, accountLabel, friendProblem, groupGames, groupKey, idIsNumber, idLabel, uidProblem } from './accounts'
import GachaAccountModal, { type AccountFields } from './GachaAccountModal'
import { pityOf } from './pity'
import { assetSrc } from '../types'
import { shortDate } from '../utils/datePrefs'

interface Props {
  games: GachaGame[]
  setPageMeta: (meta: PageMeta | null) => void
  onCreate: (game: GachaGame) => void
  onUpdate: (gameId: string, patch: Partial<GachaGame> | ((game: GachaGame) => Partial<GachaGame>)) => void
  onDelete: (gameId: string) => void
}

const SELECTED_KEY = 'omnio.gachaGame'
const TAB_KEY = 'omnio.gachaTab'
type Tab = 'banners' | 'roster' | 'planner' | 'calendar' | 'stats'
const TABS: Tab[] = ['banners', 'roster', 'planner', 'calendar', 'stats']
const TOPS_SHOWN = 12
const SORT_KEY = 'omnio.gachaRosterSort'
const sortLabel = (s: RosterSort) => t(({ rarity: 'Rarity', copies: 'Copies', recent: 'Most recent', name: 'Name', element: 'Element' } as const)[s])

function NewGameModal({ taken, onCreate, onClose }: { taken: Set<string>; onCreate: (g: GachaGame) => void; onClose: () => void }) {
  const free = GACHA_PRESETS.filter((p) => !taken.has(p.id))
  const [preset, setPreset] = useState<string | null>(free[0]?.id ?? null)
  const [title, setTitle] = useState('')
  const [server, setServer] = useState('')
  const [uid, setUid] = useState('')
  const [friendCode, setFriendCode] = useState('')
  const chosen = GACHA_PRESETS.find((p) => p.id === preset)
  const titleTaken = !preset && !!title.trim() && taken.has(groupKey({ title, preset: undefined }))
  const problem = uidProblem({ preset: preset ?? undefined }, uid) ?? friendProblem({ preset: preset ?? undefined }, friendCode)
  const typeUid = (v: string) => { setUid(v); const sv = chosen?.uid.serverOf?.(v.trim()); if (sv) setServer(sv) }
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel gacha-new-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('New gacha game')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body arcade-new-form">
          <div className="gacha-presets">
            {GACHA_PRESETS.map((p) => {
              const added = taken.has(p.id)
              return (
                <button key={p.id} type="button" disabled={added} className={preset === p.id ? 'gacha-preset on' : 'gacha-preset'} style={{ ['--game' as string]: p.color }} onClick={() => { setPreset(p.id); setServer(''); setFriendCode('') }}>
                  <span className="gacha-dot" style={{ background: p.color }} />
                  <strong>{p.title}</strong>
                  <small>{added ? t('Already added; another server is another account of it.') : p.banners.map((b) => t(b.name)).join(' · ')}</small>
                </button>
              )
            })}
            <button type="button" className={preset === null ? 'gacha-preset on' : 'gacha-preset'} onClick={() => setPreset(null)}>
              <span className="gacha-dot" />
              <strong>{t('Other game')}</strong>
              <small>{t('One banner to start; add the rest in Edit game.')}</small>
            </button>
          </div>
          {!preset && (
            <div className="field-group">
              <label>{t('Name')}</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('e.g. Blue Archive')} />
              {titleTaken && <p className="gacha-import-error">{t('That game is already added.')}</p>}
            </div>
          )}
          {chosen && (
            <div className="gacha-unit-form-row">
              <label className="field-group">
                <span>{t('Server')}</span>
                <select value={server} onChange={(e) => setServer(e.target.value)}>
                  <option value="">{t('No server')}</option>
                  {chosen.servers.map((s) => <option key={s.id} value={s.id}>{t(s.name)}</option>)}
                </select>
              </label>
              <label className="field-group">
                <span>{t('{id} (optional)', { id: idLabel({ preset: chosen.id }) })}</span>
                <input value={uid} onChange={(e) => typeUid(e.target.value)} inputMode={idIsNumber({ preset: chosen.id }) ? 'numeric' : undefined} />
              </label>
              {chosen.friend && (
                <label className="field-group">
                  <span>{t('{id} (optional)', { id: t(chosen.friend.label) })}</span>
                  <input value={friendCode} onChange={(e) => setFriendCode(e.target.value)} />
                </label>
              )}
            </div>
          )}
          {chosen && <p className="hint">{t(chosen.uid.hint)}{chosen.friend && <> {t(chosen.friend.hint)}</>}</p>}
          {problem && <p className="gacha-import-error">{problem}</p>}
          <p className="hint">{t('Pity numbers come from each game\'s published rates and can be changed per banner.')}</p>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" disabled={(!preset && (!title.trim() || titleTaken)) || !!problem} onClick={() => { onCreate(newGachaGame(preset, title, { server: server || undefined, uid: uid.trim() || undefined, friendCode: (chosen?.friend && friendCode.trim()) || undefined })); onClose() }}>{t('Create')}</button>
        </div>
      </div>
    </div>
  )
}

function describe(p: GachaPull, game: GachaGame): string {
  const banner = game.banners.find((b) => b.id === p.bannerId)
  const top = banner?.topRarity ?? 5
  if (p.bannerStart) return banner?.mileage ? t('Mileage spent') : t('New run of the banner')
  if (p.baseline) return p.guaranteed ? t('Starting point: pity {n}, next one guaranteed', { n: p.count }) : t('Starting point: pity {n}', { n: p.count })
  if (p.rarity > 0) {
    const r = rarityLabel(game, p.rarity)
    const what = p.name ? `${r} ${p.name}` : r
    return p.rarity >= top && p.lostFiftyFifty ? `${what} · ${t('lost the 50/50')}` : what
  }
  return plural(p.count, '{n} pull', '{n} pulls')
}

export default function GachaView({ games, setPageMeta, onCreate, onUpdate, onDelete }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(() => { try { return localStorage.getItem(SELECTED_KEY) } catch { return null } })
  const [newOpen, setNewOpen] = useState(false)
  const [inGame, setInGame] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState<'add' | 'edit' | null>(null)
  const [showLog, setShowLog] = useState(false)
  const [allTops, setAllTops] = useState(false)
  const [tab, setTab] = useState<Tab>(() => { try { const v = localStorage.getItem(TAB_KEY) as Tab; return TABS.includes(v) ? v : 'banners' } catch { return 'banners' } })
  const chooseTab = (v: Tab) => { setTab(v); try { localStorage.setItem(TAB_KEY, v) } catch {} }
  const [search, setSearch] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const [hidden, setHidden] = useState<Set<GachaField>>(() => loadHidden())
  const toggleField = (f: GachaField) => setHidden((h) => { const n = new Set(h); if (n.has(f)) n.delete(f); else n.add(f); saveHidden(n); return n })
  const [filters, setFilters] = useState<RosterFilters>(NO_FILTERS)
  const [sort, setSort] = useState<RosterSort>(() => { try { const v = localStorage.getItem(SORT_KEY) as RosterSort; return ROSTER_SORTS.includes(v) ? v : 'rarity' } catch { return 'rarity' } })
  const chooseSort = (v: RosterSort) => { setSort(v); try { localStorage.setItem(SORT_KEY, v) } catch {} }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f' && searchRef.current) {
        e.preventDefault()
        searchRef.current.focus()
        searchRef.current.select()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const game = games.find((g) => g.id === selectedId) ?? games[0] ?? null
  const groups = useMemo(() => groupGames(games), [games])
  const group = game ? groups.find((g) => g.key === groupKey(game)) : undefined
  const taken = new Set(groups.map((g) => g.key))
  const choose = (id: string) => {
    setSelectedId(id)
    setInGame(true)
    try { localStorage.setItem(SELECTED_KEY, id) } catch {}
  }

  const updated = useRef(new Set<string>())
  useEffect(() => {
    for (const g of games) {
      if (updated.current.has(g.id)) continue
      updated.current.add(g.id)
      const patch = presetUpdate(g)
      if (patch) onUpdate(g.id, patch)
    }
  }, [games, onUpdate])


  const states = useMemo(() => (game ? game.banners.map((b) => ({ banner: b, state: pityOf(game, b) })) : []), [game])
  const roster = useMemo(() => (game ? buildRoster(game) : []), [game])
  const names = useMemo(() => roster.map((e) => e.name).sort((a, b) => a.localeCompare(b)), [roster])
  const attrValues = (kind: 'element' | 'class') => Array.from(new Set(roster.map((e) => e.unit?.info?.attributes.find((a) => a.kind === kind)?.value).filter((v): v is string => !!v))).sort()
  const elements = attrValues('element').join('|')
  const classes = attrValues('class').join('|')
  const accountsOf = group?.accounts ?? (game ? [game] : [])
  const deleteCurrent = () => {
    if (!game) return
    if (accountsOf.length > 1) {
      if (window.confirm(t('Delete the account "{account}" of {title} and everything logged in it?', { account: accountLabel(game), title: game.title }))) {
        onDelete(game.id)
        choose(accountsOf.find((a) => a.id !== game.id)!.id)
      }
    } else if (window.confirm(t('Delete "{title}" and everything logged in it?', { title: game.title }))) onDelete(game.id)
  }
  useEffect(() => {
    const inside = !!game && inGame
    const rosterTab = inside && tab === 'roster'
    setPageMeta({
      icon: <GachaIcon />,
      title: inside ? game!.title : t('Gacha'),
      count: inside ? undefined : { n: groups.length, unit: groups.length === 1 ? 'game' : 'games' },
      onBack: inside ? () => setInGame(false) : undefined,
      actions: (
        <GachaControls
          search={search}
          onSearch={(v) => { setSearch(v); if (v && inside && tab !== 'roster') chooseTab('roster') }}
          searchRef={searchRef}
          placeholder={inside ? t('Search the roster') : t('Search games')}
          filters={rosterTab ? {
            value: filters,
            onChange: setFilters,
            rarities: raritiesOf(game!, 'character').map((r) => ({ value: r, label: rarityLabel(game!, r) })),
            elements: elements ? elements.split('|') : [],
            classes: classes ? classes.split('|') : [],
          } : undefined}
          sort={rosterTab ? { value: sort, onChange: chooseSort, label: sortLabel } : undefined}
          hidden={hidden}
          onToggleField={toggleField}
          fieldsFor={inside ? 'hero' : 'card'}
          menu={inside ? [
            ...(HISTORY_SOURCES[game!.preset ?? ''] ? [{ label: t('Import history'), icon: <DownloadIcon size={14} />, onClick: () => setImportOpen(true) }] : []),
            { label: t('Edit game'), icon: <PencilIcon size={14} />, onClick: () => setEditOpen(true) },
            { label: t('Edit this account'), icon: <PencilIcon size={14} />, onClick: () => setAccountOpen('edit') },
            { label: t('Add an account'), icon: <PlusIcon size={14} />, onClick: () => setAccountOpen('add') },
            { label: t('All games'), icon: <GridIcon size={14} />, onClick: () => setInGame(false) },
            { label: accountsOf.length > 1 ? t('Delete this account') : t('Delete game'), icon: <TrashIcon size={14} />, onClick: deleteCurrent, danger: true },
          ] : [
            { label: t('New gacha game'), icon: <PlusIcon size={14} />, onClick: () => setNewOpen(true) },
          ]}
          addLabel={t('+ Add game')}
          onAdd={() => setNewOpen(true)}
        />
      ),
      chips: undefined,
    })
  }, [groups.length, setPageMeta, game?.id, game?.title, game?.preset, inGame, tab, search, filters, sort, hidden, elements, classes, accountsOf.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const bannerName = (id: string) => t(game?.banners.find((b) => b.id === id)?.name ?? '?')
  const topOf = (id: string) => game?.banners.find((b) => b.id === id)?.topRarity ?? 5

  const log = (bannerId: string, pull: Omit<GachaPull, 'id' | 'bannerId' | 'createdAt'>) => {
    if (!game) return
    const next: GachaGame = { ...game, pulls: [...game.pulls, { ...pull, id: crypto.randomUUID(), bannerId, createdAt: Date.now() }] }
    onUpdate(game.id, { pulls: next.pulls })
    const key = pull.name ? unitKey(pull.name) : ''
    if (!hasPortraitSource(game) || !key || pull.rarity <= 0) return
    const entry = buildRoster(next).find((e) => e.key === key)
    if (!entry || entry.unit?.portrait) return
    void fetchPortraits(game, [entry]).then(({ found }) => {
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
        {newOpen && <NewGameModal taken={taken} onCreate={(g) => { onCreate(g); choose(g.id) }} onClose={() => setNewOpen(false)} />}
      </div>
    )
  }

  if (!inGame) {
    return (
      <div className="content-scroll gacha-view">
        <GachaGameGrid groups={groups.filter((g) => !search.trim() || g.main.title.toLowerCase().includes(search.trim().toLowerCase()))} hidden={hidden} onOpen={(g) => choose((g.accounts.find((a) => a.id === selectedId) ?? g.accounts[0]).id)} />
        {newOpen && <NewGameModal taken={taken} onCreate={(g) => { onCreate(g); choose(g.id) }} onClose={() => setNewOpen(false)} />}
      </div>
    )
  }

  const accounts = group?.accounts ?? [game]
  const saveAccount = (fields: AccountFields) => {
    if (accountOpen === 'edit') {
      onUpdate(game.id, { server: fields.server, uid: fields.uid, friendCode: fields.friendCode, account: fields.account, playerLevel: fields.playerLevel, ...(fields.server !== game.server ? { eventsFetchedAt: undefined } : {}) })
      return
    }
    const fresh = newGachaGame(game.preset ?? null, game.title, fields)
    const next: GachaGame = {
      ...fresh, title: game.title, color: game.color, cover: game.cover, wiki: game.wiki, installDir: game.installDir, account: fields.account, playerLevel: fields.playerLevel,
      starScale: game.starScale, skillRange: game.skillRange, playerLevelMax: game.playerLevelMax,
      ...(game.preset ? {} : { banners: game.banners.map((b) => ({ ...b, id: crypto.randomUUID(), lastImportedId: undefined })), dupeNames: game.dupeNames, dupeScale: game.dupeScale }),
    }
    onCreate(next)
    choose(next.id)
  }
  const saveGame = (patch: Partial<GachaGame>) => {
    onUpdate(game.id, patch)
    const shared: Partial<GachaGame> = {}
    for (const k of ['title', 'color', 'cover', 'poster', 'wiki', 'wikis', 'starScale', 'skillRange', 'playerLevelMax'] as const) if (k in patch) (shared as Record<string, unknown>)[k] = patch[k]
    for (const a of accounts) if (a.id !== game.id && Object.keys(shared).length) onUpdate(a.id, shared)
  }

  const tops = states
    .flatMap(({ banner, state }) => state.tops.map((x) => ({ ...x, banner })))
    .sort((a, b) => b.pull.createdAt - a.pull.createdAt)
  const entries = [...game.pulls].sort((a, b) => b.createdAt - a.createdAt)
  const fifty = fiftyFifty(game)
  const totalPulls = states.reduce((n, s) => n + s.state.total, 0)
  const avgTop = tops.length > 0 ? Math.round(tops.reduce((n, x) => n + x.at, 0) / tops.length) : undefined
  const portraitOf = new Map(roster.map((e) => [e.key, e.unit?.portrait ? assetSrc(e.unit.portrait) : e.unit?.info?.portrait ? assetSrc(e.unit.info.portrait) : undefined]))
  const shownTops = allTops ? tops : tops.slice(0, TOPS_SHOWN)
  const presetTitle = presetOf(game)?.title
  const wallet = walletOf(game)
  const tabLabel: Record<Tab, string> = { banners: t('Banners'), roster: t('Roster'), planner: t('Planner'), calendar: t('Calendar'), stats: t('Stats') }
  const tabIcon: Record<Tab, ReactNode> = { banners: <GachaIcon />, roster: <GridIcon size={15} />, planner: <StarIcon size={15} />, calendar: <CalendarIcon size={15} />, stats: <InsightsIcon /> }

  return (
    <div className="content-scroll gacha-view" style={{ ['--game' as string]: game.color ?? 'var(--accent)' }}>
      <div className="gacha-back-row">
        <button type="button" className="ghost-btn compact" onClick={() => setInGame(false)}><ArrowLeftIcon size={14} />{t('All games')}</button>
      </div>
      <header className="gacha-hero">
        {game.cover && <img className="gacha-hero-bg" src={assetSrc(game.cover)} alt="" aria-hidden />}
        <div className="gacha-hero-main">
          {game.cover
            ? <img className="gacha-hero-cover" src={assetSrc(game.cover)} alt="" />
            : <span className="gacha-hero-mono" aria-hidden>{game.title.slice(0, 1).toUpperCase()}</span>}
          <div className="gacha-hero-text">
            {presetTitle && presetTitle !== game.title && <span className="gacha-hero-kicker">{presetTitle}</span>}
            <h2>{game.title}</h2>
            <div className="gacha-accounts" role="tablist" aria-label={t('Accounts')}>
              {accounts.map((a) => (
                <button key={a.id} type="button" role="tab" aria-selected={a.id === game.id} className={a.id === game.id ? 'pill active' : 'pill'} title={accountIds(a) || undefined} onClick={() => choose(a.id)}>
                  {accountLabel(a)}
                </button>
              ))}
              <button type="button" className="icon-btn" onClick={() => setAccountOpen('edit')} title={t('Edit this account')} aria-label={t('Edit this account')}><PencilIcon size={12} /></button>
              <button type="button" className="gacha-link" onClick={() => setAccountOpen('add')}><PlusIcon size={12} />{t('Add an account')}</button>
            </div>
            <div className="gacha-hero-stats">
              {!hidden.has('level') && (
                <button type="button" className="gacha-stat gacha-stat-btn" onClick={() => setAccountOpen('edit')} title={t('Edit this account')}>
                  <strong>{game.playerLevel ?? '–'}{game.playerLevel && game.playerLevelMax ? <small>/{game.playerLevelMax}</small> : null}</strong><span>{t(playerLevelLabel(game))}</span>
                </button>
              )}
              {!hidden.has('pulls') && <span className="gacha-stat"><strong>{totalPulls}</strong><span>{t('pulls')}</span></span>}
              {!hidden.has('tops') && <span className="gacha-stat"><strong>{tops.length}</strong><span>{t('top pulls')}</span></span>}
              {!hidden.has('avgPity') && avgTop != null && <span className="gacha-stat"><strong>{avgTop}</strong><span>{t('average pity')}</span></span>}
              {!hidden.has('fifty') && fifty.total > 0 && <span className="gacha-stat"><strong>{fifty.won}/{fifty.total}</strong><span>{t('50/50 won')}</span></span>}
              {!hidden.has('roster') && <span className="gacha-stat"><strong>{roster.length}</strong><span>{t('on the roster')}</span></span>}
              {wallet && !hidden.has('currency') && <button type="button" className="gacha-stat gacha-stat-btn" onClick={() => chooseTab('planner')} title={t('Planner')}><strong>{wallet.currency.toLocaleString(locale())}</strong><span>{t(wallet.currencyName)}</span></button>}
              {wallet && !hidden.has('tickets') && <button type="button" className="gacha-stat gacha-stat-btn" onClick={() => chooseTab('planner')} title={t('Planner')}><strong>{wallet.tickets.toLocaleString(locale())}</strong><span>{t('tickets')}</span></button>}
              {wallet && !hidden.has('available') && <button type="button" className="gacha-stat gacha-stat-btn" onClick={() => chooseTab('planner')} title={t('Planner')}><strong>{wallet.available.toLocaleString(locale())}</strong><span>{t('pulls you have')}</span></button>}
              {!wallet && !hidden.has('currency') && <button type="button" className="gacha-stat gacha-stat-btn muted" onClick={() => chooseTab('planner')}><strong>–</strong><span>{t('Add what you have in the planner')}</span></button>}
            </div>
          </div>
          <div className="gacha-head-actions">
            {HISTORY_SOURCES[game.preset ?? ''] && (
              <button type="button" className="secondary-btn compact" onClick={() => setImportOpen(true)}><DownloadIcon size={13} />{t('Import history')}</button>
            )}
            <button type="button" className="secondary-btn compact" onClick={() => setEditOpen(true)}><PencilIcon size={13} />{t('Edit game')}</button>
          </div>
        </div>
        <nav className="gacha-hero-tabs" role="tablist">
          {TABS.map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => chooseTab(k)}>
              {tabIcon[k]}{tabLabel[k]}
            </button>
          ))}
        </nav>
      </header>

      {tab === 'roster' && <GachaRoster game={game} search={search} filters={filters} sort={sort} onUpdate={(patch) => onUpdate(game.id, patch)} />}
      {tab === 'planner' && <GachaPlanner game={game} onUpdate={(patch) => onUpdate(game.id, patch)} />}
      {tab === 'calendar' && <GachaCalendar game={game} onUpdate={(patch) => onUpdate(game.id, patch)} />}
      {tab === 'stats' && <GachaStats game={game} onUpdate={(patch) => onUpdate(game.id, patch)} />}
      {tab === 'banners' && (
        <>
          <div className="gacha-banners">
            {states.map(({ banner, state }) => (
              <GachaBannerCard key={banner.id} game={game} banner={banner} state={state} names={names} onLog={(p) => log(banner.id, p)} />
            ))}
          </div>

          <section className="gacha-section">
            <div className="gacha-section-head">
              <h3 className="arcade-block-title">{t('Top pulls')}<span className="arcade-block-count">{tops.length}</span></h3>
            </div>
            {tops.length === 0 ? (
              <p className="hint">{t('Your top pulls show up here with the pity they came at.')}</p>
            ) : (
              <>
                <div className="gacha-tops">
                  {shownTops.map(({ pull, at, banner }) => {
                    const img = pull.name ? portraitOf.get(unitKey(pull.name)) : undefined
                    const early = banner.softPity != null && at < banner.softPity
                    return (
                      <div key={pull.id} className={`gacha-top ${rarityClass(game, pull.rarity)}`}>
                        <span className="gacha-unit-avatar" aria-hidden>{img ? <img src={img} alt="" /> : (pull.name || '?').slice(0, 2).toUpperCase()}</span>
                        <span className="gacha-top-text">
                          <strong title={pull.name}>{pull.name || t('Unnamed')}</strong>
                          <small>{t(banner.name)} · {new Date(pull.date + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })}</small>
                          {pull.note && <small className="gacha-top-note" title={pull.note}>{pull.note}</small>}
                        </span>
                        <span className="gacha-top-tags">
                          <span className={early ? 'gacha-pity-tag early' : 'gacha-pity-tag'} title={t('Pity')}>{at}</span>
                          {banner.guarantee && <span className={pull.lostFiftyFifty ? 'gacha-top-fifty lost' : 'gacha-top-fifty'}>{pull.lostFiftyFifty ? t('Lost') : t('Won')}</span>}
                        </span>
                      </div>
                    )
                  })}
                </div>
                {tops.length > TOPS_SHOWN && (
                  <button type="button" className="gacha-link" onClick={() => setAllTops((v) => !v)}>
                    {allTops ? t('Show fewer') : t('Show all {n}', { n: tops.length })}
                  </button>
                )}
              </>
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
                    <span className="gacha-log-date">{shortDate(new Date(p.date + 'T00:00'))}</span>
                    <span className="gacha-log-banner">{bannerName(p.bannerId)}</span>
                    <span className={p.rarity >= topOf(p.bannerId) ? 'gacha-log-what top' : 'gacha-log-what'}>{describe(p, game)}</span>
                    <button type="button" className="icon-btn" aria-label={t('Remove')} title={t('Remove')} onClick={() => removePull(p.id)}><XIcon size={13} /></button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {newOpen && <NewGameModal taken={taken} onCreate={(g) => { onCreate(g); choose(g.id) }} onClose={() => setNewOpen(false)} />}
      {accountOpen && <GachaAccountModal game={game} adding={accountOpen === 'add'} accounts={accounts} onSave={saveAccount} onClose={() => setAccountOpen(null)} />}
      {importOpen && <GachaImportModal game={game} onApply={(fn) => onUpdate(game.id, fn)} onClose={() => setImportOpen(false)} />}
      {editOpen && <GachaEditModal game={game} onSave={saveGame} onClose={() => setEditOpen(false)} />}
    </div>
  )
}
