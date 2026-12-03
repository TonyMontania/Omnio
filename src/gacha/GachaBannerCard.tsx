// One banner of a gacha game: the pity as a ring filling toward hard
// pity, with the soft pity mark, the 50/50 state, the pity for the rarity below,
// and the ways to log pulls: plain pulls (1, 10 or any number), a top
// or second-tier pull, or a starting point for pulls made before. Names
// come from the game's own list, with its versions to pick from, and
// rarities read the game's way (S and A in Zenless Zone Zero).

import { useState } from 'react'
import type { GachaBanner, GachaGame, GachaPull } from '../types/gacha'
import type { PityState } from './pity'
import { averagePity, pullsLeft, sparkLeft } from './pity'
import { plural, t } from '../i18n'
import { bannerGives, kindLabel, kindsOf, rarityLabel } from './roster'
import GachaNameInput from './GachaNameInput'

interface Props {
  game: GachaGame
  banner: GachaBanner
  state: PityState
  /** Names logged before on this game, offered as suggestions. */
  names: string[]
  onLog: (pull: Omit<GachaPull, 'id' | 'bannerId' | 'createdAt'>) => void
}

const today = () => new Date().toISOString().slice(0, 10)

/**
 * The pity as a ring filling toward hard pity, with a tick where soft
 * pity starts. Without a hard pity (hard 0) it only shows the count.
 */
function PityRing({ pity, hard, soft }: { pity: number; hard: number; soft?: number }) {
  const r = 44
  const c = 2 * Math.PI * r
  const part = hard > 0 ? Math.min(1, pity / hard) : 0
  const tick = soft != null ? (soft / hard) * 360 : null
  return (
    <div className="gacha-ring" role="progressbar" aria-valuemin={0} aria-valuemax={hard || undefined} aria-valuenow={pity}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle className="gacha-ring-track" cx="50" cy="50" r={r} />
        {pity > 0 && <circle className="gacha-ring-fill" cx="50" cy="50" r={r} strokeDasharray={`${c * part} ${c}`} transform="rotate(-90 50 50)" />}
        {tick != null && (
          <line className="gacha-ring-soft" x1="50" y1="0.5" x2="50" y2="11.5" transform={`rotate(${tick} 50 50)`}>
            <title>{t('Soft pity from pull {n}', { n: soft! })}</title>
          </line>
        )}
      </svg>
      <span className="gacha-ring-text">
        <strong>{pity}</strong>
        {hard > 0 && <small>/ {hard}</small>}
      </span>
    </div>
  )
}
type Form = null | 'top' | 'minor' | 'count' | 'baseline'

export default function GachaBannerCard({ game, banner, state, names, onLog }: Props) {
  const [form, setForm] = useState<Form>(null)
  const [name, setName] = useState('')
  const [lost, setLost] = useState(false)
  const [date, setDate] = useState(today)
  const [count, setCount] = useState('')
  const [guaranteed, setGuaranteed] = useState(false)

  const open = (f: Form) => {
    setForm((cur) => (cur === f ? null : f))
    setName(''); setLost(false); setDate(today()); setCount(''); setGuaranteed(false)
  }
  const plain = (n: number) => { if (n > 0) onLog({ date: today(), count: n, rarity: 0 }) }
  const save = () => {
    if (form === 'top' || form === 'minor') {
      const rarity = form === 'top' ? banner.topRarity : banner.topRarity - 1
      onLog({ date, count: 1, rarity, name: name.trim() || undefined, lostFiftyFifty: form === 'top' && banner.guarantee ? lost : undefined })
    } else if (form === 'count') {
      plain(Math.floor(Number(count)))
    } else if (form === 'baseline') {
      const n = Math.floor(Number(count))
      if (!(n >= 0)) return
      onLog({ date: today(), count: n, rarity: 0, baseline: true, guaranteed: banner.guarantee ? guaranteed : undefined })
    }
    setForm(null)
  }

  const soft = banner.softPity && banner.softPity < banner.hardPity ? banner.softPity : undefined
  const inSoft = soft != null && state.pity >= soft
  const avg = averagePity(state)
  const spark = sparkLeft(banner, state)
  const left = pullsLeft(banner, state)
  const mileage = !!banner.mileage
  // Banners that restart per run (a spark, or pity that doesn't carry) get a button for it.
  const runs = banner.spark != null || banner.pityCarries === false
  const minorLeft = banner.minorPity ? Math.max(0, banner.minorPity - state.minorPity) : undefined
  const top = rarityLabel(game, banner.topRarity)
  const minor = rarityLabel(game, banner.topRarity - 1)
  const gives = bannerGives(banner)
  const kinds = [gives, ...kindsOf(game).filter((k) => k !== gives)]
  // Focused Selection (Arknights): after this many pulls on one run, the next top pull is the featured one.
  const focusLeft = banner.focus != null ? Math.max(0, banner.focus - state.sinceStart) : undefined

  return (
    <article className={`gacha-banner${inSoft ? ' in-soft' : ''}`}>
      <div className="gacha-banner-main">
        <PityRing pity={state.pity} hard={banner.hardPity} soft={soft} />
        <div className="gacha-banner-side">
          <header className="gacha-banner-head">
            <h3>{t(banner.name)}</h3>
            <span className="gacha-banner-total">{plural(state.total, '{n} pull', '{n} pulls')}</span>
          </header>
          <span className="gacha-pity-left">{left != null ? t('{n} to guaranteed {top}', { n: left, top }) : t('No pity: pulls since the last {top}', { top })}</span>
          <div className="gacha-facts">
            {banner.guarantee && (
              <span className={state.guaranteed ? 'gacha-chip on' : 'gacha-chip'}>
                {state.guaranteed ? t('Next {top} is the featured one', { top }) : t('Next {top}: 50/50', { top })}
              </span>
            )}
            {focusLeft != null && !(banner.guarantee && state.guaranteed) && (
              <span className={focusLeft === 0 ? 'gacha-chip on' : 'gacha-chip'} title={t('Pulls on this run of the banner: {n}', { n: state.sinceStart })}>
                {focusLeft === 0 ? t('Next {top} is the featured one', { top }) : t('{n} until the next {top} is the featured one', { n: focusLeft, top })}
              </span>
            )}
            {inSoft && <span className="gacha-chip soft">{t('Soft pity')}</span>}
            {spark != null && (
              <span className={spark === 0 ? 'gacha-chip on' : 'gacha-chip'} title={mileage ? t('Mileage: {n}', { n: state.sinceStart }) : t('Pulls on this run of the banner: {n}', { n: state.sinceStart })}>
                {mileage
                  ? (spark === 0 ? t('Mileage ready: exchange it for the featured one') : t('{n} to the mileage exchange', { n: spark }))
                  : (spark === 0 ? t('Featured one is yours') : t('{n} to the featured guarantee', { n: spark }))}
              </span>
            )}
            {minorLeft != null && <span className="gacha-chip muted">{t('{minor} within {n}', { minor, n: minorLeft })}</span>}
            {avg != null && <span className="gacha-chip muted">{t('Average {top} at {n}', { top, n: avg })}</span>}
          </div>
        </div>
      </div>

      <div className="gacha-actions">
        <button type="button" className="secondary-btn compact" onClick={() => plain(1)}>{t('+1 pull')}</button>
        <button type="button" className="secondary-btn compact" onClick={() => plain(10)}>{t('+10 pulls')}</button>
        <button type="button" className={`secondary-btn compact${form === 'count' ? ' on' : ''}`} onClick={() => open('count')}>{t('Other…')}</button>
        <button type="button" className={`add-btn compact${form === 'top' ? ' on' : ''}`} onClick={() => open('top')}>{t('Got a {r}', { r: top })}</button>
        <button type="button" className={`secondary-btn compact${form === 'minor' ? ' on' : ''}`} onClick={() => open('minor')}>{t('Got a {r}', { r: minor })}</button>
      </div>

      {form && (
        <div className="gacha-form">
          {(form === 'top' || form === 'minor') && (
            <>
              <GachaNameInput game={game} kinds={kinds} value={name} onChange={setName} known={names} placeholder={t('{kind} (optional)', { kind: kindLabel(gives, game) })} autoFocus />
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={t('Date')} />
              {form === 'top' && banner.guarantee && (
                <label className="arcade-check">
                  <input type="checkbox" checked={lost} onChange={(e) => setLost(e.target.checked)} />
                  {t('Lost the 50/50 (not the featured one)')}
                </label>
              )}
              <p className="hint">{t('Counts as one pull. Log the pulls before it with +1 / +10.')}</p>
            </>
          )}
          {form === 'count' && (
            <input type="number" min={1} value={count} onChange={(e) => setCount(e.target.value)} placeholder={t('How many pulls')} autoFocus
              onKeyDown={(e) => { if (e.key === 'Enter') save() }} />
          )}
          {form === 'baseline' && (
            <>
              <input type="number" min={0} value={count} onChange={(e) => setCount(e.target.value)} placeholder={t('Current pity in the game')} autoFocus />
              {banner.guarantee && (
                <label className="arcade-check">
                  <input type="checkbox" checked={guaranteed} onChange={(e) => setGuaranteed(e.target.checked)} />
                  {t('The next {top} is guaranteed', { top })}
                </label>
              )}
              <p className="hint">{t('For pulls made before you started logging: the count starts from here.')}</p>
            </>
          )}
          <div className="gacha-form-actions">
            <button type="button" className="ghost-btn compact" onClick={() => setForm(null)}>{t('Cancel')}</button>
            <button type="button" className="primary-btn compact" onClick={save}>{t('Save')}</button>
          </div>
        </div>
      )}
      {!form && (
        <div className="gacha-links">
          <button type="button" className="gacha-link" onClick={() => open('baseline')}>{t('Set the current pity')}</button>
          {runs && (
            <button type="button" className="gacha-link" onClick={() => {
              if (window.confirm(mileage
                ? t('Mark the mileage as spent? Its count goes back to zero.')
                : banner.pityCarries === false
                  ? t('Start a new run of this banner? The pity and the featured count go back to zero.')
                  : t('Start a new run of this banner? The featured count goes back to zero; the pity carries over.'))) onLog({ date: today(), count: 0, rarity: 0, bannerStart: true })
            }}>{mileage ? t('Spent the mileage') : t('New banner')}</button>
          )}
        </div>
      )}
    </article>
  )
}
