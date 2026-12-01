// A roster entry's page: portrait, duplicate level and copies, the
// game's own attributes (element, class, weapon, faction…), then tabs
// for skills, what each duplicate unlocks (marked up to the level you
// have) and the character's stories. Data comes from the game's files
// (unitInfo.ts) and is kept with the entry.

import { useState } from 'react'
import type { GachaGame, GachaUnitInfo } from '../types/gacha'
import type { RosterEntry } from './roster'
import { dupeLevel, dupeScaleOf } from './roster'
import { GACHA_PRESETS } from './presets'
import { assetSrc } from '../types'
import { locale, plural, t } from '../i18n'

interface Props {
  game: GachaGame
  entry: RosterEntry
  loading: boolean
  error?: string
  onLoad: () => void
  onClose: () => void
}

type Tab = 'skills' | 'dupes' | 'lore'

export default function GachaUnitPage({ game, entry, loading, error, onLoad, onClose }: Props) {
  const info: GachaUnitInfo | undefined = entry.unit?.info
  const lv = dupeLevel(game, entry)
  const scale = dupeScaleOf(game)[entry.kind]
  const current = entry.copies > 0 ? Math.min(entry.copies - 1 + scale.from, scale.max) : -1
  const dupeTitle = GACHA_PRESETS.find((p) => p.id === game.preset)?.dupeTitle ?? 'Duplicates'
  const tabs: { id: Tab; label: string; n: number }[] = info ? [
    { id: 'skills' as Tab, label: t('Skills'), n: info.skills.length },
    { id: 'dupes' as Tab, label: t(dupeTitle), n: info.dupes.length },
    { id: 'lore' as Tab, label: t('Story'), n: info.lore.length },
  ].filter((x) => x.n > 0) : []
  const [tab, setTab] = useState<Tab>('skills')
  const active = tabs.some((x) => x.id === tab) ? tab : tabs[0]?.id
  const [openLore, setOpenLore] = useState(0)
  const portrait = entry.unit?.portrait ? assetSrc(entry.unit.portrait) : info?.portrait
  const prefix = (game.dupeNames ?? { character: 'C', weapon: 'R' })[entry.kind]

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal-panel gacha-unit-page r${Math.min(entry.rarity, 6)}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{entry.name}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body gacha-unit-page-body">
          <header className="gacha-unit-hero">
            <span className="gacha-unit-avatar big" aria-hidden>
              {portrait ? <img src={portrait} alt="" /> : entry.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="gacha-unit-hero-text">
              <div className="gacha-unit-hero-line">
                <span className="gacha-unit-stars">{entry.rarity}★</span>
                <span>{entry.kind === 'weapon' ? t('Weapon') : t('Character')}</span>
                {lv.label && <span className={lv.maxed ? 'gacha-unit-level maxed' : 'gacha-unit-level'}>{lv.label}</span>}
                <span className="gacha-unit-copies-n">{plural(entry.copies, '{n} copy', '{n} copies')}</span>
              </div>
              {info && info.attributes.length > 0 && (
                <dl className="gacha-unit-attrs">
                  {info.attributes.map((a) => (
                    <div key={a.label} className={`gacha-attr ${a.kind}`}>
                      <dt>{t(a.label)}</dt>
                      <dd>{a.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </header>
          {info?.intro && <p className="gacha-unit-intro">{info.intro}</p>}

          {!info && (
            <div className="gacha-unit-empty">
              {entry.kind === 'weapon'
                ? <p className="hint">{t('Weapons have no game data yet; only characters do.')}</p>
                : (
                  <>
                    <p className="hint">{t('Load the element, class, skills, {dupes} and story from the game\'s data.', { dupes: t(dupeTitle) })}</p>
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
                      {s.icon && <span className="gacha-skill-icon"><img src={s.icon} alt="" loading="lazy" /></span>}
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
                        <span className="gacha-skill-icon">{d.icon ? <img src={d.icon} alt="" loading="lazy" /> : <b>{prefix}{d.level}</b>}</span>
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
