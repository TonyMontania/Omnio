// A game's achievements on its page: sections (base game, then each DLC)
// shown as a list, a grid of icons or one compact line each. The chosen
// view is remembered on this device.

import { useState } from 'react'
import { t } from '../i18n'
import { CheckIcon, CompactIcon, GridIcon, ListIcon } from '../icons'
import type { Achievement } from '../types'
import { groupAchievements, isSpoiler } from '../utils/steamAchievements'
import { AchievementDescription, AchievementIcon, AchievementRarity } from './AchievementParts'

type View = 'list' | 'grid' | 'compact'
const VIEW_KEY = 'omnio.achievementView'

function readView(): View {
  try {
    const v = localStorage.getItem(VIEW_KEY)
    return v === 'grid' || v === 'compact' ? v : 'list'
  } catch {
    return 'list'
  }
}

export default function AchievementsBoard({ achievements }: { achievements: Achievement[] }) {
  const [view, setView] = useState<View>(readView)
  const choose = (v: View) => {
    setView(v)
    try { localStorage.setItem(VIEW_KEY, v) } catch { /* the choice just isn't remembered */ }
  }
  const unlocked = achievements.filter((a) => a.unlockedAt).length
  const sections = groupAchievements(achievements)
  const views: { id: View; label: string; icon: JSX.Element }[] = [
    { id: 'list', label: t('List'), icon: <ListIcon size={14} /> },
    { id: 'grid', label: t('Grid'), icon: <GridIcon size={14} /> },
    { id: 'compact', label: t('Compact'), icon: <CompactIcon size={14} /> },
  ]

  return (
    <div className="field-group">
      <div className="achievement-board-head">
        <label>{t('Achievements ({unlocked} / {achievements} unlocked)', { unlocked, achievements: achievements.length })}</label>
        <div className="seg" role="tablist" aria-label={t('View')}>
          {views.map((v) => (
            <button key={v.id} type="button" role="tab" aria-selected={view === v.id} className={view === v.id ? 'on' : ''} onClick={() => choose(v.id)} title={v.label}>
              {v.icon}<span className="achievement-view-label">{v.label}</span>
            </button>
          ))}
        </div>
      </div>
      {sections.map((sec) => (
        <div key={sec.group ?? ''} className="achievement-section">
          {(sections.length > 1 || sec.group) && (
            <div className="achievement-section-head">
              <span>{sec.group ?? t('Base game')}</span>
              <span className="achievement-section-count">{t('{unlocked} / {total}', { unlocked: sec.unlocked, total: sec.items.length })}</span>
            </div>
          )}
          {view === 'list' && (
            <ul className="achievement-list detail">
              {sec.items.map((a) => (
                <li key={a.id} className={a.unlockedAt ? 'achievement-row unlocked' : 'achievement-row'}>
                  <AchievementIcon achievement={a} />
                  <div className="achievement-body">
                    <div className="achievement-name-static">{a.name}</div>
                    <AchievementDescription achievement={a} />
                    <div className="achievement-meta">
                      {a.unlockedAt && <div className="achievement-date-static">{t('Unlocked {unlockedAt}', { unlockedAt: a.unlockedAt.slice(0, 10) })}</div>}
                      <AchievementRarity achievement={a} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {view === 'grid' && (
            <ul className="achievement-grid">
              {sec.items.map((a) => (
                <li key={a.id} className={a.unlockedAt ? 'achievement-tile unlocked' : 'achievement-tile'} title={isSpoiler(a) ? undefined : a.description}>
                  <AchievementIcon achievement={a} />
                  {a.unlockedAt && <span className="achievement-tile-check" aria-label={t('Unlocked')}><CheckIcon size={12} /></span>}
                  <span className="achievement-tile-name">{a.name}</span>
                  <AchievementRarity achievement={a} />
                </li>
              ))}
            </ul>
          )}
          {view === 'compact' && (
            <ul className="achievement-compact">
              {sec.items.map((a) => (
                <li key={a.id} className={a.unlockedAt ? 'unlocked' : ''} title={isSpoiler(a) ? undefined : a.description}>
                  <AchievementIcon achievement={a} />
                  <span className="achievement-compact-name">{a.name}</span>
                  <AchievementRarity achievement={a} />
                  <span className="achievement-compact-check">{a.unlockedAt && <CheckIcon size={14} />}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}
