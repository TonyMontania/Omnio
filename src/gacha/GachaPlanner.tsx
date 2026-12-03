// Planner tab: the currency and tickets on hand (and, optionally, the
// daily income up to a date) as pulls, set against each banner's pulls to
// a sure top-rarity pull and to the featured one for sure. It only says
// what fits; whether to pull is the player's call.

import { useMemo } from 'react'
import type { GachaEvent, GachaGame, GachaPlan } from '../types/gacha'
import { rarityLabel } from './roster'
import { StarIcon } from '../icons'
import { locale, plural, t } from '../i18n'
import { availablePulls, bannerNeed, currencyOf, emptyPlan } from './planner'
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
  const avail = availablePulls(plan)
  const have = plan.until && avail.days > 0 ? avail.later : avail.now
  const states = useMemo(() => game.banners.map((b) => ({ banner: b, state: pityOf(game, b) })), [game])
  // Quick dates: when the banners on the calendar end, the ones that
  // feature a unit marked as wanted first.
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
