import type { Achievement } from '../types'
import type { TrophyGrade } from '../types/entities'

export type AchievementPlatform = 'psn' | 'xbox' | 'ra' | 'steam' | 'manual'

export function platformOf(list: Achievement[]): AchievementPlatform {
  const count: Record<AchievementPlatform, number> = { psn: 0, xbox: 0, ra: 0, steam: 0, manual: 0 }
  for (const a of list) {
    const api = a.apiName ?? ''
    if (api.startsWith('psn:') || a.grade) count.psn++
    else if (api.startsWith('xbox:')) count.xbox++
    else if (api.startsWith('ra:')) count.ra++
    else if (api) count.steam++
    else count.manual++
  }
  return (Object.entries(count) as [AchievementPlatform, number][]).sort((a, b) => b[1] - a[1])[0][0]
}

export const GRADES: TrophyGrade[] = ['platinum', 'gold', 'silver', 'bronze']

export function trophyCounts(list: Achievement[]): Record<TrophyGrade, { earned: number; total: number }> {
  const out = Object.fromEntries(GRADES.map((g) => [g, { earned: 0, total: 0 }])) as Record<TrophyGrade, { earned: number; total: number }>
  for (const a of list) {
    if (!a.grade) continue
    out[a.grade].total++
    if (a.unlockedAt) out[a.grade].earned++
  }
  return out
}

const TROPHY_WEIGHT: Record<TrophyGrade, number> = { bronze: 15, silver: 30, gold: 90, platinum: 300 }

export function trophyProgress(list: Achievement[]): number {
  const graded = list.filter((a) => a.grade && a.grade !== 'platinum')
  if (graded.length === 0) return list.length ? Math.round((list.filter((a) => a.unlockedAt).length / list.length) * 100) : 0
  const total = graded.reduce((n, a) => n + TROPHY_WEIGHT[a.grade!], 0)
  const earned = graded.filter((a) => a.unlockedAt).reduce((n, a) => n + TROPHY_WEIGHT[a.grade!], 0)
  return Math.floor((earned / total) * 100)
}

export function pointsOf(list: Achievement[], key: 'points' | 'retroPoints' = 'points'): { earned: number; total: number } | null {
  const scored = list.filter((a) => typeof a[key] === 'number')
  if (scored.length === 0) return null
  return {
    earned: scored.filter((a) => a.unlockedAt).reduce((n, a) => n + (a[key] ?? 0), 0),
    total: scored.reduce((n, a) => n + (a[key] ?? 0), 0),
  }
}

export function psnRarity(percent: number): 'Ultra Rare' | 'Very Rare' | 'Rare' | 'Common' {
  if (percent < 5) return 'Ultra Rare'
  if (percent < 15) return 'Very Rare'
  if (percent < 50) return 'Rare'
  return 'Common'
}
