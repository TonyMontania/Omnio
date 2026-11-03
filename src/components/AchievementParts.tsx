// Pieces shared by the achievement editor and the game page: the
// achievement's icon and a description that stays covered while the
// achievement is hidden and still locked, since those spoil the game.

import { useState } from 'react'
import { t } from '../i18n'
import { TrophyIcon } from '../icons'
import type { Achievement } from '../types'

export function AchievementIcon({ achievement }: { achievement: Achievement }) {
  const unlocked = !!achievement.unlockedAt
  const src = unlocked ? achievement.icon : (achievement.iconLocked ?? achievement.icon)
  if (!src) return <span className={unlocked ? 'achievement-icon fallback unlocked' : 'achievement-icon fallback'}><TrophyIcon size={18} /></span>
  return <img className={unlocked ? 'achievement-icon' : 'achievement-icon locked'} src={src} alt="" loading="lazy" />
}

/** True when the description would give away a hidden, still-locked achievement. */
export function isSpoiler(achievement: Achievement): boolean {
  return !!achievement.hidden && !achievement.unlockedAt && !!achievement.description
}

export function AchievementDescription({ achievement }: { achievement: Achievement }) {
  const [revealed, setRevealed] = useState(false)
  if (!achievement.description) return null
  if (isSpoiler(achievement) && !revealed) {
    return (
      <button type="button" className="achievement-spoiler" onClick={() => setRevealed(true)}>
        {t('Hidden achievement — tap to reveal')}
      </button>
    )
  }
  return <div className="achievement-desc-static">{achievement.description}</div>
}

/** "12.4% of players", or nothing when Steam gave no rate. */
export function AchievementRarity({ achievement }: { achievement: Achievement }) {
  if (achievement.percent === undefined) return null
  const pct = achievement.percent < 10 ? achievement.percent.toFixed(1) : Math.round(achievement.percent).toString()
  return <span className={achievement.percent < 10 ? 'achievement-percent rare' : 'achievement-percent'}>{t('{pct}% of players', { pct })}</span>
}
