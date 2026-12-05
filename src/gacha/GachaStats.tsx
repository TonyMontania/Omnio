// Stats tab: a few totals, where top pulls landed on the pity scale,
// pulls per month, and the timeline of every top pull, where each one can
// keep a note and a screenshot. The summary can be saved as an image.
// Facts only: no comparisons with other players or with earlier months.

import { useMemo, useState } from 'react'
import type { GachaGame, GachaPull } from '../types/gacha'
import { PencilIcon } from '../icons'
import { locale, plural, t } from '../i18n'
import { assetSrc } from '../types'
import { buildRoster, rarityClass, unitKey } from './roster'
import { beforeSoft, pityHistogram, pullsByMonth, topsOf, totalPulls } from './stats'
import { currencyOf } from './planner'
import GachaImagePicker from './GachaImagePicker'
import GachaShareModal from './GachaShareModal'
import { shortDate } from '../utils/datePrefs'

interface Props {
  game: GachaGame
  onUpdate: (patch: Partial<GachaGame> | ((game: GachaGame) => Partial<GachaGame>)) => void
}

function Bars({ values, labels, titles }: { values: number[]; labels: string[]; titles: string[] }) {
  const max = Math.max(1, ...values)
  return (
    <div className="gacha-bars" role="img">
      {values.map((v, i) => (
        <div key={i} className="gacha-bars-col" title={titles[i]}>
          <span className="gacha-bars-n">{v > 0 ? v : ''}</span>
          <span className="gacha-bars-bar" style={{ height: `${(v / max) * 100}%` }} />
          <span className="gacha-bars-label">{labels[i]}</span>
        </div>
      ))}
    </div>
  )
}

export default function GachaStats({ game, onUpdate }: Props) {
  const tops = useMemo(() => topsOf(game), [game])
  const roster = useMemo(() => buildRoster(game), [game])
  const portraitOf = new Map(roster.map((e) => [e.key, e.unit?.portrait ? assetSrc(e.unit.portrait) : e.unit?.info?.portrait ? assetSrc(e.unit.info.portrait) : undefined]))
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState<{ note: string; image?: string }>({ note: '' })
  const [sharing, setSharing] = useState(false)

  const pulls = totalPulls(game)
  const cur = currencyOf(game)
  const perPull = game.plan?.perPull ?? cur.cost
  const soft = beforeSoft(tops)
  const avg = tops.length ? Math.round(tops.reduce((n, x) => n + x.at, 0) / tops.length) : undefined
  const luckiest = tops.reduce<(typeof tops)[number] | undefined>((best, x) => (!best || x.at < best.at ? x : best), undefined)
  const hist = pityHistogram(tops)
  const months = pullsByMonth(game.pulls)
  const monthLabel = (key: string) => new Date(key + '-01T00:00').toLocaleDateString(locale(), { month: 'short' })

  const startEdit = (p: GachaPull) => { setEditing(p.id); setDraft({ note: p.note ?? '', image: p.image }) }
  const saveEdit = (id: string) => {
    onUpdate((g) => ({ pulls: g.pulls.map((p) => (p.id === id ? { ...p, note: draft.note.trim() || undefined, image: draft.image } : p)) }))
    setEditing(null)
  }

  // The timeline, newest first, grouped by month.
  const byMonth = new Map<string, typeof tops>()
  for (const x of [...tops].reverse()) {
    const k = x.pull.date.slice(0, 7)
    byMonth.set(k, [...(byMonth.get(k) ?? []), x])
  }

  return (
    <div className="gacha-stats">
      <div className="gacha-stats-head">
        <div className="gacha-stats-row">
          <span className="gacha-stat big"><strong>{pulls.toLocaleString(locale())}</strong><span>{t('pulls')}</span></span>
          <span className="gacha-stat big"><strong>{(pulls * perPull).toLocaleString(locale())}</strong><span>{t('{currency} worth of pulls', { currency: t(cur.currency) })}</span></span>
          <span className="gacha-stat big"><strong>{tops.length}</strong><span>{t('top pulls')}</span></span>
          {avg != null && <span className="gacha-stat big"><strong>{avg}</strong><span>{t('average pity')}</span></span>}
          {soft.of > 0 && <span className="gacha-stat big"><strong>{Math.round((soft.n / soft.of) * 100)}%</strong><span>{t('before soft pity')}</span></span>}
        </div>
        <button type="button" className="secondary-btn compact" disabled={tops.length === 0 && pulls === 0} onClick={() => setSharing(true)}>{t('Save as image')}</button>
      </div>
      {luckiest && (
        <p className="hint gacha-stats-luck">{t('Luckiest: {name} at pity {n}, on {date}.', { name: luckiest.pull.name || t('Unnamed'), n: luckiest.at, date: shortDate(new Date(luckiest.pull.date + 'T00:00')) })}</p>
      )}

      <div className="gacha-stats-charts">
        <section className="gacha-card">
          <h3 className="gacha-card-title">{t('Where your top pulls landed')}</h3>
          {tops.length === 0
            ? <p className="hint">{t('Your top pulls show up here with the pity they came at.')}</p>
            : <Bars values={hist.map((b) => b.n)} labels={hist.map((b) => String(b.to))} titles={hist.map((b) => t('Pity {from}–{to}: {n}', { from: b.from, to: b.to, n: b.n }))} />}
        </section>
        <section className="gacha-card">
          <h3 className="gacha-card-title">{t('Pulls per month')}</h3>
          <Bars values={months.map((m) => m.pulls)} labels={months.map((m) => monthLabel(m.key))} titles={months.map((m) => `${m.key}: ${plural(m.pulls, '{n} pull', '{n} pulls')}`)} />
        </section>
      </div>

      <section className="gacha-section">
        <h3 className="arcade-block-title">{t('Timeline')}<span className="arcade-block-count">{tops.length}</span></h3>
        {tops.length === 0 && <p className="hint">{t('Each top pull lands here with its date, and can keep a note and a screenshot.')}</p>}
        <div className="gacha-timeline">
          {[...byMonth.entries()].map(([month, list]) => (
            <div key={month} className="gacha-timeline-month">
              <span className="gacha-timeline-label">{new Date(month + '-01T00:00').toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}</span>
              {list.map(({ pull, at, banner }) => {
                const img = pull.name ? portraitOf.get(unitKey(pull.name)) : undefined
                return (
                  <article key={pull.id} className={`gacha-timeline-item ${rarityClass(game, pull.rarity)}`}>
                    <span className="gacha-unit-avatar" aria-hidden>{img ? <img src={img} alt="" /> : (pull.name || '?').slice(0, 2).toUpperCase()}</span>
                    <div className="gacha-timeline-body">
                      <div className="gacha-timeline-top">
                        <strong>{pull.name || t('Unnamed')}</strong>
                        <span className="gacha-pity-tag">{at}</span>
                        {banner.guarantee && <span className={pull.lostFiftyFifty ? 'gacha-top-fifty lost' : 'gacha-top-fifty'}>{pull.lostFiftyFifty ? t('Lost') : t('Won')}</span>}
                        <button type="button" className="icon-btn" onClick={() => (editing === pull.id ? setEditing(null) : startEdit(pull))} aria-label={t('Note and screenshot')} title={t('Note and screenshot')}><PencilIcon size={12} /></button>
                      </div>
                      <small>{t(banner.name)} · {new Date(pull.date + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })}</small>
                      {editing === pull.id ? (
                        <div className="gacha-timeline-edit">
                          <textarea rows={2} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder={t('A few words about this pull (optional)')} autoFocus />
                          <GachaImagePicker value={draft.image} kind="pulls" hint={`${pull.date} ${pull.name ?? 'pull'}`} onChange={(image) => setDraft({ ...draft, image })} />
                          <div className="gacha-form-actions">
                            <button type="button" className="ghost-btn compact" onClick={() => setEditing(null)}>{t('Cancel')}</button>
                            <button type="button" className="primary-btn compact" onClick={() => saveEdit(pull.id)}>{t('Save')}</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {pull.note && <p className="gacha-timeline-note">{pull.note}</p>}
                          {pull.image && <img className="gacha-timeline-shot" src={assetSrc(pull.image)} alt="" loading="lazy" />}
                        </>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          ))}
        </div>
      </section>

      {sharing && <GachaShareModal game={game} onClose={() => setSharing(false)} />}
    </div>
  )
}
