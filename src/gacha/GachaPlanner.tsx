import { useMemo, useState } from 'react'
import type { GachaEvent, GachaGame, GachaPlan } from '../types/gacha'
import { rarityLabel } from './roster'
import { StarIcon } from '../icons'
import { locale, plural, t } from '../i18n'
import { availablePulls, bannerNeed, currencyOf, emptyPlan, EXTRA_TICKETS, ticketPulls } from './planner'
import { XIcon } from '../icons'
import { pityOf } from './pity'
import { phaseOf } from './calendar'

interface Props {
  game: GachaGame
  onUpdate: (patch: Partial<GachaGame>) => void
}

const num = (v: string) => Math.max(0, Math.floor(Number(v)) || 0)
const isoDay = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Meter({ have, need, label }: { have: number; need: number; label: string }) {
  const covered = have >= need
  const pct = need > 0 ? Math.min(100, (have / need) * 100) : 100
  return (
    <div className={covered ? 'gacha-meter covered' : 'gacha-meter'}>
      <div className="gacha-meter-head">
        <span>{label}</span>
        <strong>{covered ? t('Covered') : plural(need - have, '{n} pull to go', '{n} pulls to go')}</strong>
      </div>
      <div className="gacha-meter-bar"><span style={{ width: `${pct}%` }} /></div>
      <small>{t('{have} of {need}', { have: Math.min(have, need), need })}</small>
    </div>
  )
}

export default function GachaPlanner({ game, onUpdate }: Props) {
  const plan: GachaPlan = game.plan ?? emptyPlan(game)
  const cur = currencyOf(game)
  const set = (p: Partial<GachaPlan>) => onUpdate({ plan: { ...plan, ...p } })
  const general = ticketPulls(game, true)
  const bound = ticketPulls(game, false)
  const avail = availablePulls(plan, new Date(), general)
  const presetTickets = EXTRA_TICKETS[game.preset ?? ''] ?? []
  const setExtra = (id: string, n: number) => set({ extra: { ...plan.extra, [id]: n } })
  const [newTicket, setNewTicket] = useState({ name: '', pulls: '1' })
  const addTicket = () => {
    const name = newTicket.name.trim()
    if (!name) return
    set({ custom: [...(plan.custom ?? []), { id: crypto.randomUUID(), name, pulls: Math.max(1, num(newTicket.pulls)) }] })
    setNewTicket({ name: '', pulls: '1' })
  }
  const removeTicket = (id: string) => {
    const extra = { ...plan.extra }
    delete extra[id]
    set({ custom: (plan.custom ?? []).filter((c) => c.id !== id), extra })
  }
  const have = plan.until && avail.days > 0 ? avail.later : avail.now
  const states = useMemo(() => game.banners.map((b) => ({ banner: b, state: pityOf(game, b) })), [game])
  const wanted = new Set((game.units ?? []).filter((u) => u.wanted).map((u) => u.name.trim().toLowerCase()))
  const wantedIn = (e: GachaEvent) => e.featured?.find((f) => wanted.has(f.trim().toLowerCase()))
  const ends = (game.events ?? [])
    .filter((e) => e.kind === 'banner' && e.endAt && phaseOf(e) !== 'ended')
    .sort((a, b) => (wantedIn(a) ? 0 : 1) - (wantedIn(b) ? 0 : 1) || (a.endAt ?? 0) - (b.endAt ?? 0))
    .filter((e, i, list) => list.findIndex((x) => isoDay(x.endAt!) === isoDay(e.endAt!)) === i)
    .slice(0, 4)

  return (
    <div className="gacha-planner">
      <section className="gacha-card gacha-plan-inputs">
        <h3 className="gacha-card-title">{t('What you have')}</h3>
        <div className="gacha-plan-grid">
          <label className="field-group">
            <span>{t(cur.currency)}</span>
            <input type="number" min={0} value={plan.currency || ''} placeholder="0" onChange={(e) => set({ currency: num(e.target.value) })} />
          </label>
          <label className="field-group">
            <span>{t(cur.tickets)}</span>
            <input type="number" min={0} value={plan.tickets || ''} placeholder="0" onChange={(e) => set({ tickets: num(e.target.value) })} />
          </label>
          {presetTickets.map((k) => (
            <label key={k.id} className="field-group">
              <span>{t(k.name)}{k.pulls > 1 && <small className="gacha-ticket-pulls"> ×{k.pulls}</small>}</span>
              <input type="number" min={0} value={plan.extra?.[k.id] || ''} placeholder="0" onChange={(e) => setExtra(k.id, num(e.target.value))} />
            </label>
          ))}
          {(plan.custom ?? []).map((k) => (
            <label key={k.id} className="field-group gacha-ticket-custom">
              <span>
                {k.name}{k.pulls > 1 && <small className="gacha-ticket-pulls"> ×{k.pulls}</small>}
                <button type="button" className="icon-btn" onClick={() => removeTicket(k.id)} aria-label={t('Remove')} title={t('Remove')}><XIcon size={11} /></button>
              </span>
              <input type="number" min={0} value={plan.extra?.[k.id] || ''} placeholder="0" onChange={(e) => setExtra(k.id, num(e.target.value))} />
            </label>
          ))}
          <label className="field-group">
            <span>{t('{currency} per pull', { currency: t(cur.currency) })}</span>
            <input type="number" min={1} value={plan.perPull} onChange={(e) => set({ perPull: Math.max(1, num(e.target.value)) })} />
          </label>
          <label className="field-group">
            <span>{t('Earned a day (optional)')}</span>
            <input type="number" min={0} value={plan.daily || ''} placeholder="0" onChange={(e) => set({ daily: num(e.target.value) })} />
          </label>
          <label className="field-group">
            <span>{t('Count up to (optional)')}</span>
            <input type="date" value={plan.until ?? ''} onChange={(e) => set({ until: e.target.value || undefined })} />
          </label>
        </div>
        <div className="gacha-ticket-add">
          <span className="gacha-attr-filter-label">{t('Other tickets')}</span>
          <input value={newTicket.name} onChange={(e) => setNewTicket({ ...newTicket, name: e.target.value })} placeholder={t('e.g. Event ticket')} aria-label={t('Ticket name')} onKeyDown={(e) => { if (e.key === 'Enter') addTicket() }} />
          <label className="gacha-ticket-each">
            {t('Pulls each')}
            <input type="number" min={1} value={newTicket.pulls} onChange={(e) => setNewTicket({ ...newTicket, pulls: e.target.value })} />
          </label>
          <button type="button" className="secondary-btn compact" disabled={!newTicket.name.trim()} onClick={addTicket}>{t('+ Add ticket')}</button>
        </div>
        {ends.length > 0 && (
          <div className="gacha-plan-quick">
            <span className="gacha-attr-filter-label">{t('Until')}</span>
            {ends.map((e) => {
              const w = wantedIn(e)
              return (
                <button key={e.id} type="button" className={`${plan.until === isoDay(e.endAt!) ? 'pill active' : 'pill'}${w ? ' wanted' : ''}`} onClick={() => set({ until: isoDay(e.endAt!) })} title={w ? t('Features {name}, marked as wanted', { name: w }) : undefined}>
                  {w && <StarIcon size={11} />}
                  {t('{title} ends', { title: w ?? e.featured?.[0] ?? t(e.title) })} · {new Date(e.endAt!).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })}
                </button>
              )
            })}
          </div>
        )}
      </section>

      <section className="gacha-plan-total">
        <div className="gacha-stat big">
          <strong>{avail.now}</strong>
          <span>{t('pulls now')}</span>
        </div>
        {plan.until && avail.days > 0 && (
          <div className="gacha-stat big">
            <strong>{avail.later}</strong>
            <span>{t('pulls by {date}', { date: new Date(plan.until + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short' }) })}</span>
          </div>
        )}
        {bound > 0 && (
          <div className="gacha-stat big">
            <strong>+{bound}</strong>
            <span>{t('with tickets for other banners')}</span>
          </div>
        )}
        {plan.until && avail.days > 0 && plan.daily === 0 && <p className="hint">{t('Add what you earn a day to count it up to that date.')}</p>}
      </section>

      <div className="gacha-plan-banners">
        {states.map(({ banner, state }) => {
          const need = bannerNeed(banner, state)
          const top = rarityLabel(game, banner.topRarity)
          return (
            <article key={banner.id} className="gacha-card gacha-plan-banner">
              <header>
                <h4>{t(banner.name)}</h4>
                <span className="gacha-chip muted">{t('Pity {n}', { n: state.pity })}{banner.guarantee && state.guaranteed ? ` · ${t('guaranteed')}` : ''}</span>
              </header>
              {need.toTop != null && <Meter have={have} need={need.toTop} label={t('Sure {top}', { top })} />}
              {need.toFeatured != null && <Meter have={have} need={need.toFeatured} label={t('Sure featured')} />}
            </article>
          )
        })}
      </div>
      <p className="hint">{t('Worst cases: hard pity, and losing the 50/50 first where the banner has one. Most top pulls come sooner.')}</p>
    </div>
  )
}
