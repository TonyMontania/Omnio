import { useState } from 'react'
import { locale, t, tk } from '../i18n'
import { TrophyIcon } from '../icons'
import type { Achievement } from '../types'
import type { TrophyGrade } from '../types/entities'
import { isSpoiler } from '../utils/steamAchievements'
import { GRADES, pointsOf, psnRarity, trophyCounts, trophyProgress, type AchievementPlatform } from '../utils/achievementPlatform'
import ServiceLogo from './ServiceLogo'

const RARE = 10

export function AchievementIcon({ achievement, platform }: { achievement: Achievement; platform?: AchievementPlatform }) {
  const unlocked = !!achievement.unlockedAt
  const src = unlocked ? achievement.icon : (achievement.iconLocked ?? achievement.icon)
  const rare = platform === 'steam' && unlocked && achievement.percent !== undefined && achievement.percent < RARE
  if (!src) return <span className={unlocked ? 'achievement-icon fallback unlocked' : 'achievement-icon fallback'}><TrophyIcon size={18} /></span>
  const img = <img className={unlocked ? 'achievement-icon' : 'achievement-icon locked'} src={src} alt="" loading="lazy" />
  return rare ? <span className="achievement-icon-rare" title={t('Rare achievement')}>{img}</span> : img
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

const pctText = (p: number) => (p < 10 ? p.toFixed(1) : Math.round(p).toString())
const num = (n: number) => n.toLocaleString(locale())

export function TrophyGlyph({ grade, size = 16 }: { grade: TrophyGrade; size?: number }) {
  return <span className={`trophy-glyph trophy-${grade}`} title={t(GRADE_LABELS[grade])}><TrophyIcon size={size} /></span>
}

export function GamerscoreG({ value }: { value: number }) {
  return <span className="xbox-score"><b aria-hidden>G</b>{num(value)}</span>
}

const RA_KINDS: Record<string, string> = { progression: tk('Progression'), win_condition: tk('Win condition'), missable: tk('Missable') }

export function AchievementRarity({ achievement, platform = 'manual' }: { achievement: Achievement; platform?: AchievementPlatform }) {
  const a = achievement
  const pct = a.percent
  if (platform === 'psn' || (platform === 'manual' && a.grade)) {
    return (
      <>
        {a.grade && <TrophyGlyph grade={a.grade} />}
        {pct !== undefined && <span className={pct < 5 ? 'achievement-percent rare' : 'achievement-percent'}>{t(psnRarity(pct))} · {pctText(pct)}%</span>}
      </>
    )
  }
  if (platform === 'xbox') {
    return (
      <>
        {a.points !== undefined && <GamerscoreG value={a.points} />}
        {pct !== undefined && <span className={pct < RARE ? 'achievement-percent rare' : 'achievement-percent'}>{t('{pct}% of gamers', { pct: pctText(pct) })}</span>}
      </>
    )
  }
  if (platform === 'ra') {
    return (
      <>
        {a.points !== undefined && <span className="ra-points">{t('{n} points', { n: a.points })}{a.retroPoints !== undefined && a.retroPoints !== a.points && <small> ({num(a.retroPoints)})</small>}</span>}
        {a.kind && RA_KINDS[a.kind] && <span className={`ra-kind ra-${a.kind}`}>{t(RA_KINDS[a.kind])}</span>}
        {pct !== undefined && <span className="achievement-percent">{t('Unlocked by {pct}% of players', { pct: pctText(pct) })}</span>}
      </>
    )
  }
  if (platform === 'steam') {
    if (pct === undefined) return null
    return (
      <span className={pct < RARE ? 'steam-rarity rare' : 'steam-rarity'}>
        <span className="steam-rarity-bar" aria-hidden><span style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} /></span>
        <span className="steam-rarity-text">{t('{pct}% of players', { pct: pctText(pct) })}</span>
      </span>
    )
  }
  if (pct === undefined) return null
  return <span className={pct < RARE ? 'achievement-percent rare' : 'achievement-percent'}>{t('{pct}% of players', { pct: pctText(pct) })}</span>
}

export function AchievementSummary({ list, platform }: { list: Achievement[]; platform: AchievementPlatform }) {
  const unlocked = list.filter((a) => a.unlockedAt).length
  const share = list.length ? Math.round((unlocked / list.length) * 100) : 0
  const logo = platform === 'psn' ? <ServiceLogo service="playstation" /> : platform === 'xbox' ? <ServiceLogo service="xbox" /> : platform === 'steam' ? <ServiceLogo service="steam" /> : platform === 'ra' ? <span className="ra-mark">RA</span> : null
  if (platform === 'manual') return null

  if (platform === 'psn') {
    const counts = trophyCounts(list)
    const progress = trophyProgress(list)
    return (
      <div className="ach-summary ach-psn">
        <span className="ach-summary-logo">{logo}</span>
        <div className="ach-summary-main">
          <div className="ach-summary-line"><strong>{progress}%</strong><span>{t('{unlocked} of {total} trophies', { unlocked, total: list.length })}</span></div>
          <div className="ach-summary-bar" aria-hidden><span style={{ width: `${progress}%` }} /></div>
        </div>
        <div className="ach-trophy-counts">
          {GRADES.filter((g) => counts[g].total > 0).map((g) => (
            <span key={g} className="ach-trophy-count"><TrophyGlyph grade={g} size={18} /><b>{counts[g].earned}</b><small>/{counts[g].total}</small></span>
          ))}
        </div>
      </div>
    )
  }

  if (platform === 'xbox') {
    const score = pointsOf(list)
    return (
      <div className="ach-summary ach-xbox">
        <span className="ach-summary-logo">{logo}</span>
        <div className="ach-summary-main">
          <div className="ach-summary-line">
            {score ? <><GamerscoreG value={score.earned} /><span>/ {num(score.total)}</span></> : <strong>{share}%</strong>}
            <span className="ach-summary-sub">{t('{unlocked} of {total} achievements', { unlocked, total: list.length })}</span>
          </div>
          <div className="ach-summary-bar" aria-hidden><span style={{ width: `${score && score.total ? (score.earned / score.total) * 100 : share}%` }} /></div>
        </div>
      </div>
    )
  }

  if (platform === 'ra') {
    const pts = pointsOf(list)
    const retro = pointsOf(list, 'retroPoints')
    return (
      <div className="ach-summary ach-ra">
        <span className="ach-summary-logo">{logo}</span>
        <div className="ach-summary-main">
          <div className="ach-summary-line">
            {pts ? <strong>{t('{earned} / {total} points', { earned: num(pts.earned), total: num(pts.total) })}</strong> : <strong>{share}%</strong>}
            {retro && <span className="ach-summary-sub">{t('{n} RetroPoints', { n: num(retro.earned) })}</span>}
            <span className="ach-summary-sub">{t('{unlocked} of {total} achievements', { unlocked, total: list.length })}</span>
          </div>
          <div className="ach-summary-bar" aria-hidden><span style={{ width: `${share}%` }} /></div>
        </div>
      </div>
    )
  }

  return (
    <div className="ach-summary ach-steam">
      <span className="ach-summary-logo">{logo}</span>
      <div className="ach-summary-main">
        <div className="ach-summary-line"><span>{t('{unlocked} of {total} achievements earned', { unlocked, total: list.length })}</span><strong>({share}%)</strong></div>
        <div className="ach-summary-bar" aria-hidden><span style={{ width: `${share}%` }} /></div>
      </div>
    </div>
  )
}

const GRADE_LABELS: Record<TrophyGrade, string> = {
  platinum: tk('Platinum'), gold: tk('Gold'), silver: tk('Silver'), bronze: tk('Bronze'),
}
