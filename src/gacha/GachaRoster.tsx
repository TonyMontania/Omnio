// A gacha game's roster: a card per character, weapon or Bangboo with
// its portrait, duplicate level (C2, R1…) and copies. Copies from the pull log count
// by themselves; − / + adjust the ones got another way, and units can be
// added by hand (free characters, ones from before the log). A star marks
// the ones you want; they can be on the roster with no copies yet. Games
// with a public profile fill levels and duplicates from the account's
// showcase (profile.ts). Games that raise characters with shards (Make
// Drama) show and edit the star level and the shards on hand instead.

import { useMemo, useState } from 'react'
import type { GachaGame, GachaUnit, GachaUnitKind } from '../types/gacha'
import { PencilIcon, StarIcon, TrashIcon } from '../icons'
import { plural, t } from '../i18n'
import { buildRoster, dupeLevel, dupeNamesOf, starState, kindLabel, kindsLabel, kindsOf, raritiesOf, rarityClass, rarityLabel, ROSTER_SORTS, sortRoster, unitKey, type RosterEntry, type RosterSort } from './roster'
import GachaNameInput from './GachaNameInput'
import GachaImagePicker from './GachaImagePicker'
import { fetchPortraits, portraitSourcesOf, withPortraits } from './wikiImages'
import { thumbSrc } from '../types'
import GachaUnitPage from './GachaUnitPage'
import { withSkillLevel } from './levels'
import { hasUnitInfo, infoOutdated, loadUnitInfo } from './unitInfo'
import type { GachaUnitInfo } from '../types/gacha'
import { hasRemoteImages, saveInfoImages } from './offlineIcons'
import { applyProfile, fetchProfile, hasProfile, PROFILE_SOURCE } from './profile'
import { idLabel } from './accounts'
import { SyncIcon } from '../icons'
import { shortDate } from '../utils/datePrefs'

// Pages whose web images were already sent to be saved this session.
const savingImages = new Set<string>()

interface Props {
  game: GachaGame
  onUpdate: (patch: Partial<GachaGame> | ((game: GachaGame) => Partial<GachaGame>)) => void
}

type Filter = 'all' | 'wanted' | GachaUnitKind
const SORT_KEY = 'omnio.gachaRosterSort'
const sortLabel = (s: RosterSort) => t(({ rarity: 'Rarity', copies: 'Copies', recent: 'Most recent', name: 'Name', element: 'Element' } as const)[s])

interface Draft { name: string; kind: GachaUnitKind; rarity: number; copies: string; notes: string; portrait?: string; wanted?: boolean; sourceId?: string; stars?: number; shards?: string }
const emptyDraft = (rarity = 5): Draft => ({ name: '', kind: 'character', rarity, copies: '1', notes: '' })

function initials(name: string): string {
  const w = name.trim().split(/\s+/).filter(Boolean)
  return (w.length > 1 ? w[0][0] + w[1][0] : name.slice(0, 2)).toUpperCase()
}

export default function GachaRoster({ game, onUpdate }: Props) {
  const [filter, setFilter] = useState<Filter>('all')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  // New entries start at the game's top rarity (6★ in Arknights).
  // The game's own top rarity (NIKKE's SSR is 3); 5 at least for games set up by hand.
  const topRarity = raritiesOf(game, 'character')[0] ?? Math.max(5, ...game.banners.map((b) => b.topRarity))
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(topRarity))
  const [sort, setSort] = useState<RosterSort>(() => { try { const v = localStorage.getItem(SORT_KEY) as RosterSort; return ROSTER_SORTS.includes(v) ? v : 'rarity' } catch { return 'rarity' } })
  const chooseSort = (s: RosterSort) => { setSort(s); try { localStorage.setItem(SORT_KEY, s) } catch { /* not remembered */ } }
  const roster = useMemo(() => sortRoster(buildRoster(game), sort), [game, sort])
  // Element and class filters, from the game data loaded on the entries.
  const [attrFilter, setAttrFilter] = useState<{ element?: string; class?: string }>({})
  const attrOf = (e: RosterEntry, kind: 'element' | 'class') => e.unit?.info?.attributes.find((a) => a.kind === kind)?.value
  const attrValues = (kind: 'element' | 'class') => Array.from(new Set(roster.map((e) => attrOf(e, kind)).filter((v): v is string => !!v))).sort()
  const shown = roster.filter((e) => (filter === 'all' || e.kind === filter || (filter === 'wanted' && e.unit?.wanted))
    && (!attrFilter.element || attrOf(e, 'element') === attrFilter.element)
    && (!attrFilter.class || attrOf(e, 'class') === attrFilter.class))
  const count = (k: GachaUnitKind) => roster.filter((e) => e.kind === k).length
  const wantedCount = roster.filter((e) => e.unit?.wanted).length
  const names = dupeNamesOf(game)
  const kinds = kindsOf(game)
  // The game's own fan database, then its wikis.
  const sources = portraitSourcesOf(game)
  const wiki = sources[0]
  const [lookup, setLookup] = useState<{ done: number; total: number } | null>(null)
  const [lookupNote, setLookupNote] = useState('')
  const missing = roster.filter((e) => !e.unit?.portrait)
  // Portraits for every entry without one, from the game's wiki.
  const findAll = async () => {
    if (!wiki || missing.length === 0) return
    setLookupNote('')
    setLookup({ done: 0, total: missing.length })
    const { found, error } = await fetchPortraits(game, missing, (done, total) => setLookup({ done, total }))
    setLookup(null)
    if (found.length > 0) onUpdate((g) => ({ units: withPortraits(g, buildRoster(g), found) }))
    setLookupNote(error
      ? t('Couldn\'t reach the wiki: {error}', { error: t(error) })
      : t('Found {found} of {total} on the wiki.', { found: found.length, total: missing.length }))
  }
  // One entry, from its edit form.
  const findOne = async (name: string) => {
    if (!wiki || !name.trim()) return
    const key = unitKey(name)
    const { found, error } = await fetchPortraits(game, [{ key, name: name.trim(), kind: draft.kind, rarity: draft.rarity, copies: 0, pulled: 0 }])
    if (found[0]) setDraft((d) => ({ ...d, portrait: found[0].path }))
    else setLookupNote(error ? t('Couldn\'t reach the wiki: {error}', { error: t(error) }) : t('No image for "{name}" on the wiki.', { name: name.trim() }))
  }

  // Game data (element, class, skills, duplicate unlocks, story) per entry.
  const canLoad = (kind: GachaUnitKind) => hasUnitInfo(game.preset, kind)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(new Set())
  const [infoErrors, setInfoErrors] = useState<Record<string, string>>({})
  const [bulk, setBulk] = useState<{ done: number; total: number } | null>(null)
  const withoutInfo = roster.filter((e) => canLoad(e.kind) && !e.unit?.info)
  const saveInfo = (key: string, info: GachaUnitInfo) => onUpdate((g) => {
    const list = [...(g.units ?? [])]
    const i = list.findIndex((u) => unitKey(u.name) === key)
    if (i >= 0) list[i] = { ...list[i], info }
    else {
      const e = buildRoster(g).find((x) => x.key === key)
      if (e) list.push({ id: crypto.randomUUID(), name: e.name, kind: e.kind, rarity: e.rarity, baseCopies: 0, info, createdAt: Date.now() })
    }
    return { units: list }
  })
  // The page's art and icons are then saved with the library, so it
  // shows offline.
  const saveImages = async (key: string, name: string, info: GachaUnitInfo) => {
    if (!hasRemoteImages(info)) return
    savingImages.add(key)
    saveInfo(key, await saveInfoImages(info, name))
  }
  const loadInfo = async (e: RosterEntry): Promise<boolean> => {
    setLoadingKeys((s) => new Set(s).add(e.key))
    let info: GachaUnitInfo
    try {
      info = await loadUnitInfo(game.preset, e.name, e.kind, e.unit?.sourceId)
      saveInfo(e.key, info)
      setInfoErrors((m) => { const n = { ...m }; delete n[e.key]; return n })
    } catch (err) {
      setInfoErrors((m) => ({ ...m, [e.key]: (err as Error).message }))
      return false
    } finally {
      setLoadingKeys((s) => { const n = new Set(s); n.delete(e.key); return n })
    }
    await saveImages(e.key, e.name, info)
    return true
  }
  const loadAll = async () => {
    const list = withoutInfo
    setLookupNote('')
    setBulk({ done: 0, total: list.length })
    let ok = 0
    for (let i = 0; i < list.length; i++) {
      if (await loadInfo(list[i])) ok++
      setBulk({ done: i + 1, total: list.length })
    }
    setBulk(null)
    setLookupNote(t('Loaded game data for {ok} of {total}.', { ok, total: list.length }))
  }
  // Levels and duplicates from the account's profile (its in-game showcase).
  const [profiling, setProfiling] = useState(false)
  const loadProfile = async () => {
    if (!game.uid) { setLookupNote(t('Add this account\'s {id} first, with the pencil next to the account.', { id: idLabel(game) })); return }
    setProfiling(true)
    setLookupNote('')
    try {
      const list = await fetchProfile(game)
      if (list.length === 0) {
        setLookupNote(t('Nothing on show in this profile. Put characters in the in-game showcase, wait a few minutes and try again.'))
        return
      }
      const { units, changed } = applyProfile(game, list)
      if (changed.length) onUpdate({ units })
      setLookupNote(changed.length
        ? t('Updated from the profile: {names}. Only what is on the in-game showcase is shared.', { names: changed.join(', ') })
        : t('The roster already matches the profile.'))
    } catch (err) {
      setLookupNote(t('Couldn\'t read the profile: {error}', { error: t((err as Error).message) }))
    } finally {
      setProfiling(false)
    }
  }
  const openEntry = roster.find((e) => e.key === openKey)
  // A page loaded before images were saved gets them saved when opened;
  // one saved before the game's data grew is loaded again.
  const open = (e: RosterEntry) => {
    setOpenKey(e.key)
    const info = e.unit?.info
    if (info && infoOutdated(game.preset, info) && !loadingKeys.has(e.key)) { void loadInfo(e); return }
    if (info && hasRemoteImages(info) && !savingImages.has(e.key)) void saveImages(e.key, e.name, info)
  }

  const units = game.units ?? []
  const saveUnit = (u: GachaUnit) => onUpdate({ units: units.some((x) => x.id === u.id) ? units.map((x) => (x.id === u.id ? u : x)) : [...units, u] })
  const unitFor = (e: RosterEntry): GachaUnit => e.unit ?? { id: crypto.randomUUID(), name: e.name, kind: e.kind, rarity: e.rarity, baseCopies: 0, createdAt: Date.now() }
  const bump = (e: RosterEntry, by: number) => {
    const u = unitFor(e)
    saveUnit({ ...u, baseCopies: Math.max(0, u.baseCopies + by) })
  }
  const toggleWanted = (e: RosterEntry) => {
    const u = unitFor(e)
    saveUnit({ ...u, wanted: u.wanted ? undefined : true })
  }
  const remove = (e: RosterEntry) => {
    if (!e.unit) return
    if (!window.confirm(t('Remove "{name}" from the roster?', { name: e.name }))) return
    onUpdate({ units: units.filter((x) => x.id !== e.unit!.id) })
  }

  const startEdit = (e: RosterEntry) => {
    setAdding(false)
    setEditing(e.key)
    setDraft({ name: e.name, kind: e.kind, rarity: e.rarity, copies: String(e.unit?.baseCopies ?? 0), notes: e.unit?.notes ?? '', portrait: e.unit?.portrait, wanted: e.unit?.wanted, sourceId: e.unit?.sourceId, stars: e.unit?.stars, shards: e.unit?.shards ? String(e.unit.shards) : '' })
  }
  // Stars are kept only above the rarity they start at; no shards, none stored.
  const starFields = (d: Draft): Pick<GachaUnit, 'stars' | 'shards'> => {
    if (!game.starScale || d.kind !== 'character') return { stars: undefined, shards: undefined }
    const shards = Math.max(0, Math.floor(Number(d.shards)) || 0)
    const stars = d.stars != null && d.stars > d.rarity ? Math.min(d.stars, game.starScale.max) : undefined
    return { stars, shards: shards || undefined }
  }
  const commitEdit = (e: RosterEntry) => {
    const name = draft.name.trim() || e.name
    const u = unitFor(e)
    const next: GachaUnit = { ...u, name, kind: draft.kind, rarity: draft.rarity, baseCopies: Math.max(0, Math.floor(Number(draft.copies)) || 0), notes: draft.notes.trim() || undefined, portrait: draft.portrait, wanted: draft.wanted || undefined, sourceId: draft.sourceId, ...starFields(draft) }
    // A new name is carried to the pulls logged under the old one.
    const renamed = unitKey(name) !== e.key
    const pulls = renamed ? game.pulls.map((p) => (p.name && unitKey(p.name) === e.key ? { ...p, name } : p)) : game.pulls
    const list = units.some((x) => x.id === next.id) ? units.map((x) => (x.id === next.id ? next : x)) : [...units, next]
    onUpdate({ units: list, pulls })
    setEditing(null)
  }
  const commitAdd = () => {
    const name = draft.name.trim()
    if (!name) return
    const existing = roster.find((e) => e.key === unitKey(name))
    const copies = Math.max(0, Math.floor(Number(draft.copies)) || 0)
    if (existing) {
      const u = unitFor(existing)
      saveUnit({ ...u, baseCopies: u.baseCopies + copies, portrait: draft.portrait ?? u.portrait, wanted: draft.wanted || u.wanted, sourceId: u.sourceId ?? draft.sourceId })
    } else {
      saveUnit({ id: crypto.randomUUID(), name, kind: draft.kind, rarity: draft.rarity, baseCopies: copies, notes: draft.notes.trim() || undefined, portrait: draft.portrait, wanted: draft.wanted || undefined, sourceId: draft.sourceId, ...starFields(draft), createdAt: Date.now() })
    }
    setAdding(false)
    setDraft(emptyDraft(topRarity))
  }

  const fields = (withName: boolean) => (
    <div className="gacha-unit-form">
      <div className="gacha-unit-image-row">
        <GachaImagePicker value={draft.portrait} kind="portrait" round hint={draft.name || 'portrait'} onChange={(portrait) => setDraft((d) => ({ ...d, portrait }))} />
        {wiki && <button type="button" className="secondary-btn compact" disabled={!draft.name.trim()} onClick={() => void findOne(draft.name)}>{t('Look up on the wiki')}</button>}
      </div>
      <GachaNameInput
        game={game}
        kinds={kinds}
        known={roster.map((e) => e.name)}
        value={draft.name}
        // A name changed by hand no longer points at the picked entry.
        onChange={(name) => setDraft((d) => ({ ...d, name, sourceId: undefined }))}
        onPick={(c) => setDraft((d) => ({ ...d, name: c.name, kind: c.kind, rarity: c.rarity, sourceId: c.id }))}
        placeholder={withName ? t('Name') : undefined}
        ariaLabel={t('Name')}
        autoFocus={withName}
      />
      <div className="gacha-unit-form-row">
        {kinds.length > 1 && (
          <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as GachaUnitKind })} aria-label={t('Kind')}>
            {kinds.map((k) => <option key={k} value={k}>{kindLabel(k, game)}</option>)}
          </select>
        )}
        <select value={draft.rarity} onChange={(e) => setDraft({ ...draft, rarity: Number(e.target.value) })} aria-label={t('Rarity')}>
          {Array.from(new Set([...raritiesOf(game, draft.kind), draft.rarity])).sort((a, b) => b - a).map((r) => <option key={r} value={r}>{rarityLabel(game, r)}</option>)}
        </select>
        <label className="gacha-unit-copies">
          {withName ? t('Copies') : t('Copies outside the log')}
          <input type="number" min={0} value={draft.copies} onChange={(e) => setDraft({ ...draft, copies: e.target.value })} />
        </label>
      </div>
      {game.starScale && draft.kind === 'character' && (
        <div className="gacha-unit-form-row">
          <label className="gacha-unit-copies">
            {t('Stars')}
            <select value={Math.max(draft.rarity, draft.stars ?? draft.rarity)} onChange={(e) => setDraft({ ...draft, stars: Number(e.target.value) })}>
              {Array.from({ length: Math.max(1, game.starScale.max - Math.min(draft.rarity, game.starScale.max) + 1) }, (_, i) => Math.min(draft.rarity, game.starScale!.max) + i).map((n) => <option key={n} value={n}>{n}★</option>)}
            </select>
          </label>
          <label className="gacha-unit-copies">
            {t(game.starScale.shard)}
            <input type="number" min={0} value={draft.shards ?? ''} onChange={(e) => setDraft({ ...draft, shards: e.target.value })} placeholder="0" />
          </label>
        </div>
      )}
      <input value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder={t('Notes (optional)')} />
      <label className="arcade-cell-check">
        <input type="checkbox" checked={!!draft.wanted} onChange={(e) => setDraft({ ...draft, wanted: e.target.checked, copies: withName && e.target.checked && draft.copies === '1' ? '0' : draft.copies })} />
        {t('Wanted: one you\'d like to get')}
      </label>
    </div>
  )

  if (openEntry) {
    return (
      <GachaUnitPage
        game={game}
        entry={openEntry}
        loading={loadingKeys.has(openEntry.key)}
        error={infoErrors[openEntry.key]}
        onLoad={() => void loadInfo(openEntry)}
        onToggleWanted={() => toggleWanted(openEntry)}
        onEdit={() => { setOpenKey(null); startEdit(openEntry) }}
        onBack={() => setOpenKey(null)}
        onModuleLevel={(id, level) => {
          const u = unitFor(openEntry)
          const modules = { ...u.modules }
          if (level > 0) modules[id] = level
          else delete modules[id]
          saveUnit({ ...u, modules: Object.keys(modules).length ? modules : undefined })
        }}
        onSkillLevel={(skill, level) => {
          const u = unitFor(openEntry)
          saveUnit({ ...u, skillLevels: withSkillLevel(game, u, skill, level) })
        }}
        onUnitPatch={(patch) => saveUnit({ ...unitFor(openEntry), ...patch })}
      />
    )
  }

  return (
    <div className="gacha-roster">
      <div className="gacha-roster-bar">
        <div className="seg" role="tablist">
          {([['all', kinds.length > 1 ? t('All') : kindsLabel(kinds[0], game), roster.length], ...(kinds.length > 1 ? kinds.map((k) => [k, kindsLabel(k, game), count(k)]) : []), ...(wantedCount > 0 ? [['wanted', t('Wishlist'), wantedCount]] : [])] as [Filter, string, number][]).map(([k, label, n]) => (
            <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>
              {label}<span className="seg-count">{n}</span>
            </button>
          ))}
        </div>
        <div className="gacha-roster-tools">
          <label className="gacha-sort">
            <span>{t('Sort')}</span>
            <select value={sort} onChange={(e) => chooseSort(e.target.value as RosterSort)}>
              {ROSTER_SORTS.map((s) => <option key={s} value={s}>{sortLabel(s)}</option>)}
            </select>
          </label>
          {hasProfile(game.preset) && (
            <button type="button" className="secondary-btn compact" disabled={profiling} onClick={() => void loadProfile()} title={t('Levels and duplicates of the characters on the in-game showcase, from {source}', { source: PROFILE_SOURCE })}>
              <SyncIcon size={13} />{profiling ? t('Reading the profile…') : t('Load from the profile')}
            </button>
          )}
          {withoutInfo.length > 0 && (
            <button type="button" className="secondary-btn compact" disabled={!!bulk} onClick={() => void loadAll()}>
              {bulk ? t('Loading… {done}/{total}', bulk) : plural(withoutInfo.length, 'Load game data for {n}', 'Load game data for {n}')}
            </button>
          )}
          {wiki && missing.length > 0 && (
            <button type="button" className="secondary-btn compact" disabled={!!lookup} onClick={() => void findAll()} title={t('From {wiki}', { wiki: sources.join(', ') })}>
              {lookup ? t('Looking up… {done}/{total}', lookup) : plural(missing.length, 'Find {n} portrait', 'Find {n} portraits')}
            </button>
          )}
          <button type="button" className="add-btn compact" onClick={() => { setEditing(null); setAdding((v) => !v); setDraft(emptyDraft(topRarity)) }}>{t('+ Add to roster')}</button>
        </div>
      </div>
      {(['element', 'class'] as const).map((kind) => {
        const values = attrValues(kind)
        if (values.length < 2) return null
        return (
          <div key={kind} className="gacha-attr-filter">
            <span className="gacha-attr-filter-label">{kind === 'element' ? t('Element') : t('Class')}</span>
            <button type="button" className={!attrFilter[kind] ? 'pill active' : 'pill'} onClick={() => setAttrFilter((f) => ({ ...f, [kind]: undefined }))}>{t('All')}</button>
            {values.map((v) => (
              <button key={v} type="button" className={attrFilter[kind] === v ? 'pill active' : 'pill'} onClick={() => setAttrFilter((f) => ({ ...f, [kind]: f[kind] === v ? undefined : v }))}>{v}</button>
            ))}
          </div>
        )
      })}
      {lookupNote && <p className="hint gacha-lookup-note">{lookupNote}</p>}
      {!wiki && roster.length > 0 && <p className="hint gacha-lookup-note">{t('Set the game\'s Fandom wiki in Edit game to fill portraits automatically.')}</p>}

      {adding && (
        <div className="gacha-card gacha-unit-adding">
          {fields(true)}
          <div className="gacha-form-actions">
            <button type="button" className="ghost-btn compact" onClick={() => setAdding(false)}>{t('Cancel')}</button>
            <button type="button" className="primary-btn compact" disabled={!draft.name.trim()} onClick={commitAdd}>{t('Add')}</button>
          </div>
        </div>
      )}

      {roster.length === 0 && !adding ? (
        <div className="gacha-empty-card">
          <span className="gacha-hero-mono" aria-hidden>{game.title.slice(0, 1).toUpperCase()}</span>
          <p className="hint">{t('{kinds} show up here as you log {minor} and {top} pulls with their name. You can also add the ones you got another way.', {
            kinds: kindsOf(game).map((k) => kindsLabel(k, game)).join(' / '),
            top: rarityLabel(game, raritiesOf(game, 'character')[0]),
            minor: rarityLabel(game, raritiesOf(game, 'character')[1] ?? raritiesOf(game, 'character')[0]),
          })}</p>
        </div>
      ) : (
        <div className="gacha-units">
          {shown.map((e) => {
            const lv = dupeLevel(game, e)
            const base = e.unit?.baseCopies ?? 0
            const art = e.unit?.portrait ? thumbSrc(e.unit.portrait) : e.unit?.info?.portrait ? thumbSrc(e.unit.info.portrait) : undefined
            if (editing === e.key) {
              return (
                <div key={e.key} className="gacha-card gacha-unit editing">
                  {fields(false)}
                  <p className="hint">{plural(e.pulled, '{n} copy comes from the log.', '{n} copies come from the log.')}</p>
                  <div className="gacha-form-actions">
                    <button type="button" className="ghost-btn compact" onClick={() => setEditing(null)}>{t('Cancel')}</button>
                    <button type="button" className="primary-btn compact" onClick={() => commitEdit(e)}>{t('Save')}</button>
                  </div>
                </div>
              )
            }
            return (
              <div key={e.key} className={`gacha-card gacha-unit ${rarityClass(game, e.rarity)}${e.copies === 0 ? ' none' : ''}`}>
                <button type="button" className="gacha-unit-top" onClick={() => open(e)} title={t('Open')}>
                  <span className="gacha-unit-art" aria-hidden>
                    {art ? <img src={art} alt="" loading="lazy" /> : <span className="gacha-unit-initials">{initials(e.name)}</span>}
                    <span className="gacha-unit-stars">{rarityLabel(game, e.rarity)}</span>
                    {e.copies === 0 && e.unit?.wanted
                      ? <span className="gacha-unit-level wanted">{t('Wanted')}</span>
                      : <span className={lv.maxed ? 'gacha-unit-level maxed' : 'gacha-unit-level'} title={t('Duplicate level')}>{lv.label || `${names[e.kind]}–`}</span>}
                  </span>
                  <span className="gacha-unit-id">
                    <strong title={e.name}>{e.name}</strong>
                    <small>{[attrOf(e, 'element'), attrOf(e, 'class') ?? kindLabel(e.kind, game), e.unit?.level ? t('Lv. {n}', { n: e.unit.level }) : ''].filter(Boolean).join(' · ')}</small>
                  </span>
                </button>
                <div className="gacha-unit-meta">
                  <span>{plural(e.copies, '{n} copy', '{n} copies')}{lv.extra > 0 && ` · ${t('+{n} past the top', { n: lv.extra })}`}</span>
                  {(() => {
                    const st = e.copies > 0 ? starState(game, e) : null
                    if (!st) return null
                    return <span>{st.need ? `${t(st.shard)} ${st.shards}/${st.need}` : `${t(st.shard)} ${st.shards}`}</span>
                  })()}
                  {e.firstDate && <span>{t('First on {date}', { date: shortDate(new Date(e.firstDate + 'T00:00')) })}</span>}
                </div>
                {e.unit?.notes && <p className="gacha-unit-notes">{e.unit.notes}</p>}
                <div className="gacha-unit-actions">
                  <button type="button" className="icon-btn" onClick={() => bump(e, -1)} disabled={base <= 0} aria-label={t('One copy less')} title={base <= 0 && e.pulled > 0 ? t('These copies come from the log; remove the pull there') : t('One copy less')}>−</button>
                  <button type="button" className="icon-btn" onClick={() => bump(e, 1)} aria-label={t('One copy more')} title={t('One copy more')}>+</button>
                  <span className="gacha-unit-spacer" />
                  <button type="button" className={e.unit?.wanted ? 'icon-btn gacha-wanted on' : 'icon-btn gacha-wanted'} onClick={() => toggleWanted(e)} aria-pressed={!!e.unit?.wanted} aria-label={t('Wanted')} title={e.unit?.wanted ? t('Wanted: on the planner and calendar') : t('Mark as wanted')}><StarIcon size={13} /></button>
                  <button type="button" className="icon-btn" onClick={() => startEdit(e)} aria-label={t('Edit')} title={t('Edit')}><PencilIcon size={13} /></button>
                  {e.unit && e.pulled === 0 && (
                    <button type="button" className="icon-btn" onClick={() => remove(e)} aria-label={t('Remove')} title={t('Remove')}><TrashIcon size={13} /></button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
