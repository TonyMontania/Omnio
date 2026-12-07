// Calendar tab: the game's banners, events and challenges, running ones
// first with how far along they are, then upcoming ones. Fetched where
// the game has a calendar source (refreshed when older than a few
// hours); entries can always be added by hand. Units marked as wanted
// stand out on their banners, and birthdays of the roster's characters
// coming up in the next weeks are listed.

import { useEffect, useMemo, useState } from 'react'
import type { GachaEvent, GachaGame } from '../types/gacha'
import { CalendarIcon, StarIcon, SyncIcon, TrashIcon } from '../icons'
import { locale, plural, t } from '../i18n'
import { calendarNotForServer, calendarSource, daysTo, fetchCalendar, hasCalendar, mergeCalendar, phaseOf, sortEvents, upcomingBirthdays } from './calendar'
import { buildRoster, unitKey } from './roster'
import { assetSrc } from '../types'
import GachaImagePicker from './GachaImagePicker'
import { useKeptUrls } from './webMirror'

interface Props {
  game: GachaGame
  onUpdate: (patch: Partial<GachaGame> | ((game: GachaGame) => Partial<GachaGame>)) => void
}

const STALE = 6 * 3600 * 1000
const KIND_LABEL: Record<GachaEvent['kind'], string> = { banner: 'Banner', event: 'Event', challenge: 'Challenge' }
const day = (ms: number) => new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })

interface Draft { title: string; kind: GachaEvent['kind']; start: string; end: string; featured: string; image?: string }
const emptyDraft: Draft = { title: '', kind: 'banner', start: '', end: '', featured: '' }

export default function GachaCalendar({ game, onUpdate }: Props) {
  const canFetch = hasCalendar(game.preset, game.server)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [showEnded, setShowEnded] = useState(false)

  const refresh = async () => {
    if (!game.preset) return
    setLoading(true)
    setError('')
    try {
      const fetched = await fetchCalendar(game.preset, game.server)
      onUpdate((g) => ({ events: mergeCalendar(g, fetched), eventsFetchedAt: Date.now() }))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    if (canFetch && Date.now() - (game.eventsFetchedAt ?? 0) > STALE) void refresh()
    // Once per account opened, and again when its server changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.id, game.server])

  // Event art, saved for offline the first time it shows.
  const keptArt = useKeptUrls((game.events ?? []).map((e) => e.image))

  // Portraits of featured names already on the roster, and the wanted ones.
  const roster = useMemo(() => buildRoster(game), [game])
  const portraits = useMemo(() => {
    const m = new Map<string, string>()
    for (const e of roster) {
      const p = e.unit?.portrait ? assetSrc(e.unit.portrait) : e.unit?.info?.portrait ? assetSrc(e.unit.info.portrait) : undefined
      if (p) m.set(e.key, p)
    }
    return m
  }, [roster])
  const wanted = new Set(roster.filter((e) => e.unit?.wanted).map((e) => e.key))
  const birthdays = upcomingBirthdays(roster.map((e) => ({ name: e.name, key: e.key, birthday: e.unit?.info?.birthday })), 30)
  const source = calendarSource(game.preset)

  const now = Date.now()
  const all = sortEvents(game.events ?? [], now)
  const running = all.filter((e) => phaseOf(e, now) === 'now')
  const soon = all.filter((e) => phaseOf(e, now) === 'soon')
  const ended = all.filter((e) => phaseOf(e, now) === 'ended')

  const add = () => {
    const title = draft.title.trim()
    if (!title) return
    const startAt = draft.start ? new Date(draft.start + 'T00:00').getTime() : undefined
    const endAt = draft.end ? new Date(draft.end + 'T23:59').getTime() : undefined
    const featured = draft.featured.split(',').map((s) => s.trim()).filter(Boolean)
    const ev: GachaEvent = { id: crypto.randomUUID(), title, kind: draft.kind, startAt, endAt, featured: featured.length ? featured : undefined, image: draft.image, manual: true }
    onUpdate((g) => ({ events: [...(g.events ?? []), ev] }))
    setDraft(emptyDraft)
    setAdding(false)
  }
  const remove = (id: string) => onUpdate((g) => ({ events: (g.events ?? []).filter((e) => e.id !== id) }))

  const card = (e: GachaEvent) => {
    const phase = phaseOf(e, now)
    const span = e.startAt != null && e.endAt != null ? e.endAt - e.startAt : 0
    const done = span > 0 && phase === 'now' ? Math.min(100, ((now - e.startAt!) / span) * 100) : phase === 'ended' ? 100 : 0
    const when = phase === 'now'
      ? (e.endAt != null ? plural(daysTo(e.endAt, now), 'Ends in {n} day', 'Ends in {n} days') : t('Running'))
      : phase === 'soon' ? plural(daysTo(e.startAt!, now), 'Starts in {n} day', 'Starts in {n} days') : t('Ended')
    return (
      <article key={e.id} className={`gacha-event ${e.kind} ${phase}`}>
        {e.image && <img className="gacha-event-art" src={assetSrc(keptArt(e.image))} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.hidden = true }} />}
        <div className="gacha-event-body">
          <div className="gacha-event-top">
            <span className="gacha-event-kind">{t(KIND_LABEL[e.kind])}</span>
            <span className="gacha-event-when">{when}</span>
          </div>
          <strong className="gacha-event-title">{t(e.title)}</strong>
          {e.featured && e.featured.length > 0 && (
            <div className="gacha-event-featured">
              {e.featured.map((n) => {
                const p = portraits.get(unitKey(n))
                const w = wanted.has(unitKey(n))
                return (
                  <span key={n} className={w ? 'gacha-event-unit wanted' : 'gacha-event-unit'} title={w ? t('Marked as wanted') : undefined}>
                    <span className="gacha-unit-avatar tiny" aria-hidden>{p ? <img src={p} alt="" /> : n.slice(0, 1)}</span>
                    {n}
                    {w && <StarIcon size={11} />}
                  </span>
                )
              })}
            </div>
          )}
          <div className="gacha-event-dates">
            <CalendarIcon size={12} />
            <span>{e.startAt != null ? day(e.startAt) : '…'} – {e.endAt != null ? day(e.endAt) : '…'}</span>
            {e.manual && (
              <button type="button" className="icon-btn" onClick={() => remove(e.id)} aria-label={t('Remove')} title={t('Remove')}><TrashIcon size={12} /></button>
            )}
          </div>
          {phase === 'now' && span > 0 && <div className="gacha-event-progress"><span style={{ width: `${done}%` }} /></div>}
        </div>
      </article>
    )
  }

  return (
    <div className="gacha-calendar">
      <div className="gacha-roster-bar">
        <p className="hint gacha-calendar-source">
          {canFetch
            ? (game.eventsFetchedAt ? t('From {source}, updated {date}', { source, date: new Date(game.eventsFetchedAt).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }) : t('From {source}', { source }))
            : calendarNotForServer(game.preset, game.server)
              ? t('The calendar source follows the Global server; for this server, add its banners and events by hand.')
              : t('This game has no calendar source yet; add its banners and events by hand.')}
        </p>
        <div className="gacha-roster-tools">
          {canFetch && (
            <button type="button" className="secondary-btn compact" disabled={loading} onClick={() => void refresh()}>
              <SyncIcon size={13} />{loading ? t('Updating…') : t('Update')}
            </button>
          )}
          <button type="button" className="add-btn compact" onClick={() => setAdding((v) => !v)}>{t('+ Add entry')}</button>
        </div>
      </div>
      {error && <p className="gacha-import-error">{t('Couldn\'t load the calendar: {error}', { error })}</p>}

      {adding && (
        <div className="gacha-card gacha-event-form">
          <div className="gacha-unit-form-row">
            <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder={t('Name')} autoFocus />
            <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as GachaEvent['kind'] })} aria-label={t('Kind')}>
              {(Object.keys(KIND_LABEL) as GachaEvent['kind'][]).map((k) => <option key={k} value={k}>{t(KIND_LABEL[k])}</option>)}
            </select>
          </div>
          <div className="gacha-unit-form-row">
            <label className="gacha-unit-copies">{t('From')}<input type="date" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} /></label>
            <label className="gacha-unit-copies">{t('To')}<input type="date" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} /></label>
          </div>
          {draft.kind === 'banner' && (
            <input value={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.value })} placeholder={t('Featured, separated by commas (optional)')} />
          )}
          <GachaImagePicker value={draft.image} kind="events" hint={draft.title || 'event'} onChange={(image) => setDraft({ ...draft, image })} />
          <div className="gacha-form-actions">
            <button type="button" className="ghost-btn compact" onClick={() => setAdding(false)}>{t('Cancel')}</button>
            <button type="button" className="primary-btn compact" disabled={!draft.title.trim()} onClick={add}>{t('Add')}</button>
          </div>
        </div>
      )}

      {running.length + soon.length === 0 && !adding && (
        <p className="hint">{loading ? t('Loading…') : t('Nothing on the calendar right now.')}</p>
      )}
      {running.length > 0 && (
        <section className="gacha-section">
          <h3 className="arcade-block-title">{t('Now')}<span className="arcade-block-count">{running.length}</span></h3>
          <div className="gacha-events">{running.map(card)}</div>
        </section>
      )}
      {soon.length > 0 && (
        <section className="gacha-section">
          <h3 className="arcade-block-title">{t('Coming up')}<span className="arcade-block-count">{soon.length}</span></h3>
          <div className="gacha-events">{soon.map(card)}</div>
        </section>
      )}
      {birthdays.length > 0 && (
        <section className="gacha-section">
          <h3 className="arcade-block-title">{t('Birthdays')}<span className="arcade-block-count">{birthdays.length}</span></h3>
          <div className="gacha-birthdays">
            {birthdays.map((b) => {
              const p = portraits.get(b.key)
              const [m, d] = b.date.split('-').map(Number)
              return (
                <span key={b.key} className={b.inDays === 0 ? 'gacha-birthday today' : 'gacha-birthday'}>
                  <span className="gacha-unit-avatar" aria-hidden>{p ? <img src={p} alt="" /> : b.name.slice(0, 2).toUpperCase()}</span>
                  <span className="gacha-birthday-text">
                    <strong>{b.name}</strong>
                    <small>{new Date(2000, m - 1, d).toLocaleDateString(locale(), { day: 'numeric', month: 'long' })} · {b.inDays === 0 ? t('Today') : b.inDays === 1 ? t('Tomorrow') : plural(b.inDays, 'In {n} day', 'In {n} days')}</small>
                  </span>
                </span>
              )
            })}
          </div>
        </section>
      )}
      {ended.length > 0 && (
        <section className="gacha-section">
          <button type="button" className="gacha-link" onClick={() => setShowEnded((v) => !v)}>
            {showEnded ? t('Hide ended') : t('Show ended ({n})', { n: ended.length })}
          </button>
          {showEnded && <div className="gacha-events">{ended.map(card)}</div>}
        </section>
      )}
    </div>
  )
}
