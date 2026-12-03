// A roster entry's page: a header with its art, duplicate level and
// copies and the game's own attributes (element, class, weapon,
// faction…), then tabs for skills, what each duplicate or refinement
// level unlocks (marked up to the level you have), the materials to
// ascend it and its stories. Data comes from the game's files
// (unitInfo.ts) and is kept with the entry, its images saved locally.
// The banners it was featured on come from the game's calendar.

import { useState } from 'react'
import type { GachaGame, GachaUnitInfo } from '../types/gacha'
import type { RosterEntry } from './roster'
import { dupeLevel, dupeNamesOf, dupeScaleOf, kindLabel } from './roster'
import { GACHA_PRESETS } from './presets'
import { hasUnitInfo } from './unitInfo'
import { bannersOf } from './calendar'
import { StarIcon } from '../icons'
import { assetSrc } from '../types'
import { locale, plural, t } from '../i18n'

interface Props {
  game: GachaGame
  entry: RosterEntry
  loading: boolean
  error?: string
  onLoad: () => void
  onToggleWanted: () => void
  onClose: () => void
}

type Tab = 'skills' | 'dupes' | 'materials' | 'lore'

const birthdayLabel = (mmdd: string) => {
  const [m, d] = mmdd.split('-').map(Number)
  return new Date(2000, m - 1, d).toLocaleDateString(locale(), { day: 'numeric', month: 'long' })
}

export default function GachaUnitPage({ game, entry, loading, error, onLoad, onToggleWanted, onClose }: Props) {
  const info: GachaUnitInfo | undefined = entry.unit?.info
  const lv = dupeLevel(game, entry)
  const scale = dupeScaleOf(game)[entry.kind]
  const current = entry.copies > 0 ? Math.min(entry.copies - 1 + scale.from, scale.max) : -1
  const dupeTitle = entry.kind === 'character' ? GACHA_PRESETS.find((p) => p.id === game.preset)?.dupeTitle ?? 'Duplicates' : 'Refinements'
  const canLoad = hasUnitInfo(game.preset, entry.kind)
  const tabs: { id: Tab; label: string; n: number }[] = info ? [
    { id: 'skills' as Tab, label: t('Skills'), n: info.skills.length },
    { id: 'dupes' as Tab, label: t(dupeTitle), n: info.dupes.length },
    { id: 'materials' as Tab, label: t('Materials'), n: info.materials?.length ?? 0 },
    { id: 'lore' as Tab, label: t('Story'), n: info.lore.length },
  ].filter((x) => x.n > 0) : []
  const [tab, setTab] = useState<Tab>('skills')
  const active = tabs.some((x) => x.id === tab) ? tab : tabs[0]?.id
  const [openLore, setOpenLore] = useState(0)
  // The art the data brought is the bigger one; the roster portrait is the fallback.
  const art = info?.portrait ? assetSrc(info.portrait) : entry.unit?.portrait ? assetSrc(entry.unit.portrait) : undefined
  const avatar = entry.unit?.portrait ? assetSrc(entry.unit.portrait) : art
  const prefix = dupeNamesOf(game)[entry.kind]
  // Banners it was or will be featured on, from the calendar.
  const now = Date.now()
  const featured = bannersOf(game.events, entry.name)
  const past = featured.filter((e) => (e.startAt ?? 0) <= now)
  const next = featured.filter((e) => (e.startAt ?? 0) > now).at(-1)
  const day = (ms?: number) => (ms ? new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '')
  const wanted = !!entry.unit?.wanted

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal-panel gacha-unit-page r${Math.min(entry.rarity, 6)}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{entry.name}</h2>
          <button type="button" className={wanted ? 'icon-btn gacha-wanted on' : 'icon-btn gacha-wanted'} onClick={onToggleWanted} aria-pressed={wanted} title={wanted ? t('Wanted: on the planner and calendar') : t('Mark as wanted')} aria-label={t('Wanted')}><StarIcon size={15} /></button>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body gacha-unit-page-body">
          <header className="gacha-unit-hero">
            {art && <img className="gacha-unit-hero-bg" src={art} alt="" aria-hidden />}
            <span className="gacha-unit-avatar big" aria-hidden>
              {avatar ? <img src={avatar} alt="" /> : entry.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="gacha-unit-hero-text">
              <div className="gacha-unit-hero-line">
                <span className="gacha-unit-stars">{entry.rarity}★</span>
                <span>{kindLabel(entry.kind)}</span>
                {lv.label && <span className={lv.maxed ? 'gacha-unit-level maxed' : 'gacha-unit-level'}>{lv.label}</span>}
                <span className="gacha-unit-copies-n">{plural(entry.copies, '{n} copy', '{n} copies')}</span>
              </div>
              {info && (info.attributes.length > 0 || info.birthday) && (
                <dl className="gacha-unit-attrs">
                  {info.attributes.map((a) => (
                    <div key={a.label} className={`gacha-attr ${a.kind}`}>
                      <dt>{t(a.label)}</dt>
                      <dd>{a.value}</dd>
                    </div>
                  ))}
                  {info.birthday && (
                    <div className="gacha-attr">
                      <dt>{t('Birthday')}</dt>
                      <dd>{birthdayLabel(info.birthday)}</dd>
                    </div>
                  )}
                </dl>
              )}
              {(past.length > 0 || next) && (
                <p className="gacha-unit-reruns">
                  {past.length > 0 && <span>{plural(past.length, 'Featured on {n} banner in the calendar', 'Featured on {n} banners in the calendar')} · {t('last from {date}', { date: day(past[0].startAt) })}</span>}
                  {next && <span className="next">{t('Next: {date}', { date: day(next.startAt) })}</span>}
                </p>
              )}
            </div>
          </header>
          {info?.intro && <p className="gacha-unit-intro">{info.intro}</p>}

          {!info && (
            <div className="gacha-unit-empty">
              {!canLoad
                ? <p className="hint">{t('No game data source for this kind of entry yet.')}</p>
                : (
                  <>
                    <p className="hint">{entry.kind === 'character'
                      ? t('Load the element, class, skills, {dupes} and story from the game\'s data.', { dupes: t(dupeTitle) })
                      : t('Load the type, passive, what each refinement gives and the story from the game\'s data.')}</p>
                    <button type="button" className="primary-btn" disabled={loading} onClick={onLoad}>{loading ? t('Loading…') : t('Load game data')}</button>
                  </>
                )}
              {error && <p className="gacha-import-error">{error}</p>}
            </div>
          )}

          {info && tabs.length > 0 && (
            <>
              <div className="seg gacha-unit-tabs" role="tablist">
                {tabs.map((x) => (
                  <button key={x.id} type="button" role="tab" aria-selected={active === x.id} className={active === x.id ? 'on' : ''} onClick={() => setTab(x.id)}>
                    {x.label}<span className="seg-count">{x.n}</span>
                  </button>
                ))}
              </div>

              {active === 'skills' && (
                <ul className="gacha-skill-list">
                  {info.skills.map((s, i) => (
                    <li key={i} className="gacha-skill">
                      {s.icon && <span className="gacha-skill-icon"><img src={assetSrc(s.icon)} alt="" loading="lazy" /></span>}
                      <div>
                        {s.kind && <small>{t(s.kind)}</small>}
                        <strong>{s.name}</strong>
                        {s.description && <p>{s.description}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {active === 'dupes' && (
                <ul className="gacha-skill-list">
                  {info.dupes.map((d) => {
                    const unlocked = d.level <= current
                    return (
                      <li key={d.level} className={unlocked ? 'gacha-skill unlocked' : 'gacha-skill locked'}>
                        <span className="gacha-skill-icon">{d.icon ? <img src={assetSrc(d.icon)} alt="" loading="lazy" /> : <b>{prefix}{d.level}</b>}</span>
                        <div>
                          <small>{prefix}{d.level}{unlocked ? ` · ${t('Unlocked')}` : ''}</small>
                          <strong>{d.name}</strong>
                          {d.description && <p>{d.description}</p>}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}

              {active === 'materials' && info.materials && (
                <ul className="gacha-materials">
                  {info.materials.map((m) => (
                    <li key={m.name}>
                      <span className="gacha-skill-icon">{m.icon ? <img src={assetSrc(m.icon)} alt="" loading="lazy" /> : <b>{m.name.slice(0, 1)}</b>}</span>
                      <span className="gacha-material-name">{m.name}</span>
                      <strong>{m.count.toLocaleString(locale())}</strong>
                    </li>
                  ))}
                  <li className="hint gacha-materials-note">{t('All levels added up, from the first to the last.')}</li>
                </ul>
              )}

              {active === 'lore' && (
                <div className="gacha-lore">
                  {info.lore.map((l, i) => (
                    <section key={i} className={openLore === i ? 'open' : ''}>
                      <button type="button" className="gacha-lore-head" aria-expanded={openLore === i} onClick={() => setOpenLore(openLore === i ? -1 : i)}>{l.title || t('Story')}</button>
                      {openLore === i && <p>{l.text}</p>}
                    </section>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        <div className="modal-footer gacha-unit-footer">
          {info && (
            <span className="hint">{t('From {source}, {date}', { source: info.source, date: new Date(info.fetchedAt).toLocaleDateString(locale()) })}</span>
          )}
          {info && <button type="button" className="ghost-btn" disabled={loading} onClick={onLoad}>{loading ? t('Loading…') : t('Update')}</button>}
          {error && info && <span className="gacha-import-error">{error}</span>}
          <button type="button" className="primary-btn" onClick={onClose}>{t('Done')}</button>
        </div>
      </div>
    </div>
  )
}
