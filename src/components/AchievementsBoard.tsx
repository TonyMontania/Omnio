import { useState } from 'react'
import { locale, t } from '../i18n'
import { CheckIcon, CompactIcon, GridIcon, ListIcon, SyncIcon } from '../icons'
import type { Achievement } from '../types'
import { groupAchievements, isSpoiler } from '../utils/steamAchievements'
import { AchievementDescription, AchievementIcon, AchievementRarity, AchievementSummary } from './AchievementParts'
import { platformOf } from '../utils/achievementPlatform'

type View = 'list' | 'grid' | 'compact'

function formatUnlock(at: string): string {
  if (at.length <= 10) return at
  const d = new Date(at)
  return Number.isNaN(d.getTime()) ? at.slice(0, 10) : d.toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' })
}
const VIEW_KEY = 'omnio.achievementView'

function readView(): View {
  try {
    const v = localStorage.getItem(VIEW_KEY)
    return v === 'grid' || v === 'compact' ? v : 'list'
  } catch {
    return 'list'
  }
}

export default function AchievementsBoard({ achievements, onSync }: { achievements: Achievement[]; onSync?: () => Promise<void> }) {
  const [view, setView] = useState<View>(readView)
  const [syncing, setSyncing] = useState(false)
  const sync = async () => {
    if (!onSync) return
    setSyncing(true)
    try { await onSync() } finally { setSyncing(false) }
  }
  const choose = (v: View) => {
    setView(v)
    try { localStorage.setItem(VIEW_KEY, v) } catch {}
  }
  const unlocked = achievements.filter((a) => a.unlockedAt).length
  const sections = groupAchievements(achievements)
  const platform = platformOf(achievements)
  const views: { id: View; label: string; icon: JSX.Element }[] = [
    { id: 'list', label: t('List'), icon: <ListIcon size={14} /> },
    { id: 'grid', label: t('Grid'), icon: <GridIcon size={14} /> },
    { id: 'compact', label: t('Compact'), icon: <CompactIcon size={14} /> },
  ]

  return (
    <div className={`field-group achievement-board ach-${platform}`}>
      <div className="achievement-board-head">
        <label>{t('Achievements ({unlocked} / {achievements} unlocked)', { unlocked, achievements: achievements.length })}</label>
        {onSync && (
          <button type="button" className="secondary-btn compact achievement-sync" onClick={sync} disabled={syncing}>
            <SyncIcon size={14} />{syncing ? t('Syncing…') : t('Sync unlocks')}
          </button>
        )}
        <div className="seg" role="tablist" aria-label={t('View')}>
          {views.map((v) => (
            <button key={v.id} type="button" role="tab" aria-selected={view === v.id} className={view === v.id ? 'on' : ''} onClick={() => choose(v.id)} title={v.label}>
              {v.icon}<span className="achievement-view-label">{v.label}</span>
            </button>
          ))}
        </div>
      </div>
      <AchievementSummary list={achievements} platform={platform} />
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
                  <AchievementIcon achievement={a} platform={platform} />
                  <div className="achievement-body">
                    <div className="achievement-name-static">{a.name}</div>
                    <AchievementDescription achievement={a} />
                    <div className="achievement-meta">
                      {a.unlockedAt && <div className="achievement-date-static">{t('Unlocked {unlockedAt}', { unlockedAt: formatUnlock(a.unlockedAt) })}</div>}
                      <AchievementRarity achievement={a} platform={platform} />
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
                  <AchievementIcon achievement={a} platform={platform} />
                  {a.unlockedAt && <span className="achievement-tile-check" aria-label={t('Unlocked')}><CheckIcon size={12} /></span>}
                  <span className="achievement-tile-name">{a.name}</span>
                  <AchievementRarity achievement={a} platform={platform} />
                </li>
              ))}
            </ul>
          )}
          {view === 'compact' && (
            <ul className="achievement-compact">
              {sec.items.map((a) => (
                <li key={a.id} className={a.unlockedAt ? 'unlocked' : ''} title={isSpoiler(a) ? undefined : a.description}>
                  <AchievementIcon achievement={a} platform={platform} />
                  <span className="achievement-compact-name">{a.name}</span>
                  <AchievementRarity achievement={a} platform={platform} />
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
