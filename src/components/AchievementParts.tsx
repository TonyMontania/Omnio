// Pieces shared by the achievement editor and the game page: the
// achievement's icon and a description that stays covered while the
// achievement is hidden and still locked, since those spoil the game.

import { useState } from 'react'
import { t, tk } from '../i18n'
import { TrophyIcon } from '../icons'
import type { Achievement } from '../types'
import type { TrophyGrade } from '../types/entities'
import { isSpoiler } from '../utils/steamAchievements'

export function AchievementIcon({ achievement }: { achievement: Achievement }) {
  const unlocked = !!achievement.unlockedAt
  const src = unlocked ? achievement.icon : (achievement.iconLocked ?? achievement.icon)
  if (!src) return <span className={unlocked ? 'achievement-icon fallback unlocked' : 'achievement-icon fallback'}><TrophyIcon size={18} /></span>
  return <img className={unlocked ? 'achievement-icon' : 'achievement-icon locked'} src={src} alt="" loading="lazy" />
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
  const grade = achievement.grade ? <span className={`trophy-grade trophy-${achievement.grade}`}>{t(GRADE_LABELS[achievement.grade])}</span> : null
  if (achievement.percent === undefined) return grade
  const pct = achievement.percent < 10 ? achievement.percent.toFixed(1) : Math.round(achievement.percent).toString()
  return <>{grade}<span className={achievement.percent < 10 ? 'achievement-percent rare' : 'achievement-percent'}>{t('{pct}% of players', { pct })}</span></>
}

// PlayStation trophy grades.
const GRADE_LABELS: Record<TrophyGrade, string> = {
  platinum: tk('Platinum'), gold: tk('Gold'), silver: tk('Silver'), bronze: tk('Bronze'),
}
