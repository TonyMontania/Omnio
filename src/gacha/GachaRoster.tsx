// A gacha game's roster: a card per character or weapon with its
// duplicate level (C2, R1…) and copies. Copies from the pull log count
// by themselves; − / + adjust the ones got another way, and units can be
// added by hand (free characters, ones from before the log).

import { useMemo, useState } from 'react'
import type { GachaGame, GachaUnit, GachaUnitKind } from '../types/gacha'
import { PencilIcon, TrashIcon } from '../icons'
import { locale, plural, t } from '../i18n'
import { buildRoster, dupeLevel, sortRoster, unitKey, type RosterEntry } from './roster'
import GachaImagePicker from './GachaImagePicker'
import { fetchPortraits, wikiHost, wikiOf, withPortraits } from './wikiImages'
import { assetSrc } from '../types'

interface Props {
  game: GachaGame
  onUpdate: (patch: Partial<GachaGame> | ((game: GachaGame) => Partial<GachaGame>)) => void
}

type Filter = 'all' | GachaUnitKind
const RARITIES = [6, 5, 4, 3]

interface Draft { name: string; kind: GachaUnitKind; rarity: number; copies: string; notes: string; portrait?: string }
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
  const topRarity = Math.max(5, ...game.banners.map((b) => b.topRarity))
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(topRarity))
  const roster = useMemo(() => sortRoster(buildRoster(game)), [game])
  const shown = roster.filter((e) => filter === 'all' || e.kind === filter)
  const count = (k: GachaUnitKind) => roster.filter((e) => e.kind === k).length
  const names = game.dupeNames ?? { character: 'C', weapon: 'R' }
  const wiki = wikiOf(game)
  const [lookup, setLookup] = useState<{ done: number; total: number } | null>(null)
  const [lookupNote, setLookupNote] = useState('')
  const missing = roster.filter((e) => !e.unit?.portrait)
  // Portraits for every entry without one, from the game's wiki.
  const findAll = async () => {
    if (!wiki || missing.length === 0) return
    setLookupNote('')
    setLookup({ done: 0, total: missing.length })
    const { found, error } = await fetchPortraits(wiki, missing, (done, total) => setLookup({ done, total }))
    setLookup(null)
    if (found.length > 0) onUpdate((g) => ({ units: withPortraits(g, buildRoster(g), found) }))
    setLookupNote(error
      ? t('Couldn\'t reach the wiki: {error}', { error })
      : t('Found {found} of {total} on the wiki.', { found: found.length, total: missing.length }))
  }
  // One entry, from its edit form.
  const findOne = async (name: string) => {
    if (!wiki || !name.trim()) return
    const key = unitKey(name)
    const { found, error } = await fetchPortraits(wiki, [{ key, name: name.trim(), kind: draft.kind, rarity: draft.rarity, copies: 0, pulled: 0 }])
    if (found[0]) setDraft((d) => ({ ...d, portrait: found[0].path }))
    else setLookupNote(error ? t('Couldn\'t reach the wiki: {error}', { error }) : t('No image for "{name}" on the wiki.', { name: name.trim() }))
  }

  const units = game.units ?? []
  const saveUnit = (u: GachaUnit) => onUpdate({ units: units.some((x) => x.id === u.id) ? units.map((x) => (x.id === u.id ? u : x)) : [...units, u] })
  const unitFor = (e: RosterEntry): GachaUnit => e.unit ?? { id: crypto.randomUUID(), name: e.name, kind: e.kind, rarity: e.rarity, baseCopies: 0, createdAt: Date.now() }
  const bump = (e: RosterEntry, by: number) => {
    const u = unitFor(e)
    saveUnit({ ...u, baseCopies: Math.max(0, u.baseCopies + by) })
  }
  const remove = (e: RosterEntry) => {
    if (!e.unit) return
    if (!window.confirm(t('Remove "{name}" from the roster?', { name: e.name }))) return
    onUpdate({ units: units.filter((x) => x.id !== e.unit!.id) })
  }

  const startEdit = (e: RosterEntry) => {
    setAdding(false)
    setEditing(e.key)
    setDraft({ name: e.name, kind: e.kind, rarity: e.rarity, copies: String(e.unit?.baseCopies ?? 0), notes: e.unit?.notes ?? '', portrait: e.unit?.portrait })
  }
  const commitEdit = (e: RosterEntry) => {
    const name = draft.name.trim() || e.name
    const u = unitFor(e)
    const next: GachaUnit = { ...u, name, kind: draft.kind, rarity: draft.rarity, baseCopies: Math.max(0, Math.floor(Number(draft.copies)) || 0), notes: draft.notes.trim() || undefined, portrait: draft.portrait }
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
      saveUnit({ ...u, baseCopies: u.baseCopies + copies, portrait: draft.portrait ?? u.portrait })
    } else {
      saveUnit({ id: crypto.randomUUID(), name, kind: draft.kind, rarity: draft.rarity, baseCopies: copies, notes: draft.notes.trim() || undefined, portrait: draft.portrait, createdAt: Date.now() })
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
      {withName && <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={t('Name')} autoFocus />}
      {!withName && <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label={t('Name')} />}
      <div className="gacha-unit-form-row">
        <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as GachaUnitKind })} aria-label={t('Kind')}>
          <option value="character">{t('Character')}</option>
          <option value="weapon">{t('Weapon')}</option>
        </select>
        <select value={draft.rarity} onChange={(e) => setDraft({ ...draft, rarity: Number(e.target.value) })} aria-label={t('Rarity')}>
          {RARITIES.map((r) => <option key={r} value={r}>{r}★</option>)}
        </select>
        <label className="gacha-unit-copies">
          {withName ? t('Copies') : t('Copies outside the log')}
          <input type="number" min={0} value={draft.copies} onChange={(e) => setDraft({ ...draft, copies: e.target.value })} />
        </label>
      </div>
      <input value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder={t('Notes (optional)')} />
    </div>
  )

  return (
    <div className="gacha-roster">
      <div className="gacha-roster-bar">
        <div className="seg" role="tablist">
          {([['all', t('All'), roster.length], ['character', t('Characters'), count('character')], ['weapon', t('Weapons'), count('weapon')]] as [Filter, string, number][]).map(([k, label, n]) => (
            <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>
              {label}<span className="seg-count">{n}</span>
            </button>
          ))}
        </div>
        <div className="gacha-roster-tools">
          {wiki && missing.length > 0 && (
            <button type="button" className="secondary-btn compact" disabled={!!lookup} onClick={() => void findAll()} title={t('From {wiki}', { wiki: wikiHost(wiki) })}>
              {lookup ? t('Looking up… {done}/{total}', lookup) : plural(missing.length, 'Find {n} portrait', 'Find {n} portraits')}
            </button>
          )}
          <button type="button" className="add-btn compact" onClick={() => { setEditing(null); setAdding((v) => !v); setDraft(emptyDraft(topRarity)) }}>{t('+ Add to roster')}</button>
        </div>
      </div>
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
        <p className="hint">{t('Characters and weapons show up here as you log 4★ and 5★ pulls with their name. You can also add the ones you got another way.')}</p>
      ) : (
        <div className="gacha-units">
          {shown.map((e) => {
            const lv = dupeLevel(game, e)
            const base = e.unit?.baseCopies ?? 0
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
              <div key={e.key} className={`gacha-card gacha-unit r${Math.min(e.rarity, 6)}`}>
                <div className="gacha-unit-top">
                  <span className="gacha-unit-avatar" aria-hidden>
                    {e.unit?.portrait ? <img src={assetSrc(e.unit.portrait)} alt="" /> : initials(e.name)}
                  </span>
                  <div className="gacha-unit-id">
                    <strong title={e.name}>{e.name}</strong>
                    <small>{e.rarity}★ · {e.kind === 'weapon' ? t('Weapon') : t('Character')}</small>
                  </div>
                  <span className={lv.maxed ? 'gacha-unit-level maxed' : 'gacha-unit-level'} title={t('Duplicate level')}>{lv.label || `${names[e.kind]}–`}</span>
                </div>
                <div className="gacha-unit-meta">
                  <span>{plural(e.copies, '{n} copy', '{n} copies')}{lv.extra > 0 && ` · ${t('+{n} past the top', { n: lv.extra })}`}</span>
                  {e.firstDate && <span>{t('First on {date}', { date: new Date(e.firstDate + 'T00:00').toLocaleDateString(locale()) })}</span>}
                </div>
                {e.unit?.notes && <p className="gacha-unit-notes">{e.unit.notes}</p>}
                <div className="gacha-unit-actions">
                  <button type="button" className="icon-btn" onClick={() => bump(e, -1)} disabled={base <= 0} aria-label={t('One copy less')} title={base <= 0 && e.pulled > 0 ? t('These copies come from the log; remove the pull there') : t('One copy less')}>−</button>
                  <button type="button" className="icon-btn" onClick={() => bump(e, 1)} aria-label={t('One copy more')} title={t('One copy more')}>+</button>
                  <span className="gacha-unit-spacer" />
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
