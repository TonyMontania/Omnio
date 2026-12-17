import type { AnyItem, AnimeSeason, Weekday } from '../types'

export function getCurrentAnimeSeason(now: Date = new Date()): { season: AnimeSeason; year: number } {
  const m = now.getMonth()
  const season: AnimeSeason =
    m <= 2 ? 'winter' :
    m <= 5 ? 'spring' :
    m <= 8 ? 'summer' :
    'fall'
  return { season, year: now.getFullYear() }
}

export function isCurrentlyAiring(item: AnyItem, now: Date = new Date()): boolean {
  if (item.airingStatus === 'airing') return true
  if (item.airingStatus === 'finished') return false
  if (item.airingStatus === 'not_yet_aired') return false

  if (item.airedFrom) {
    const start = new Date(item.airedFrom)
    if (!Number.isNaN(start.getTime()) && start <= now) {
      if (!item.airedTo) return true
      const end = new Date(item.airedTo)
      if (Number.isNaN(end.getTime())) return true
      if (end >= now) return true
      return false
    }
  }

  if (item.season && item.seasonYear) {
    const y = parseInt(String(item.seasonYear), 10)
    if (!Number.isNaN(y)) {
      const cur = getCurrentAnimeSeason(now)
      if (item.season === cur.season && y === cur.year) return true
    }
  }

  return false
}

const WEEKDAYS_BY_INDEX: Weekday[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

export function weekdayFromDate(iso?: string): Weekday | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  if (!m) return undefined
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? undefined : WEEKDAYS_BY_INDEX[d.getDay()]
}

export function airingWeekday(item: AnyItem): Weekday | undefined {
  return item.airingDay || weekdayFromDate(item.airedFrom)
}
