// Achievement lists imported from Steam (handlers/fetchers.rs →
// steam_achievements): names, descriptions and icons in the app's
// language, or English where the game has no translation.

import type { Achievement, StoreLink } from '../types'
import type { TrophyGrade } from '../types/entities'
import type { Language } from '../i18n'

export interface SteamAchievement {
  apiName: string
  name: string
  description: string
  hidden: boolean
  icon: string | null
  iconLocked: string | null
  percent?: number
  /** DLC the achievement belongs to, when the developer grouped them on Steam. */
  group?: string | null
  /** PlayStation trophy grade. */
  grade?: TrophyGrade | null
}

/** True when the description would give away a hidden, still-locked achievement. */
export function isSpoiler(achievement: Achievement): boolean {
  return !!achievement.hidden && !achievement.unlockedAt && !!achievement.description
}

/** Steam's language name for the app's language. */
export function steamLanguage(language: Language): string {
  return STEAM_LANGUAGES[language]
}

const STEAM_LANGUAGES: Record<Language, string> = {
  en: 'english',
  es: 'spanish',
  pt: 'brazilian',
  fr: 'french',
}

/** The Steam app id in a store URL or a bare number, or null. */
export function parseSteamAppId(input: string): string | null {
  const text = input.trim()
  if (/^\d+$/.test(text)) return text
  return text.match(/(?:store\.steampowered\.com|steamcommunity\.com)\/(?:app|stats|achievements)\/(\d+)/i)?.[1] ?? null
}

/** The app id from the game's Steam store link, if it has one. */
export function steamAppIdFromLinks(links: StoreLink[] | undefined): string | null {
  for (const link of links ?? []) {
    const id = parseSteamAppId(link.url)
    if (id) return id
  }
  return null
}

/**
 * Updates `existing` with a fresh Steam list. Achievements already in the
 * list (matched by Steam's internal name, else by name) keep their id and
 * unlock date; new ones are added in Steam's order; ones typed in by hand
 * that Steam doesn't have stay at the end.
 */
export function mergeSteamAchievements(existing: Achievement[], fetched: SteamAchievement[], newId: () => string): Achievement[] {
  const byApi = new Map(existing.filter((a) => a.apiName).map((a) => [a.apiName!, a]))
  const byName = new Map(existing.map((a) => [a.name.trim().toLowerCase(), a]))
  const used = new Set<string>()
  const merged = fetched.map((s): Achievement => {
    const prev = byApi.get(s.apiName) ?? byName.get(s.name.trim().toLowerCase())
    if (prev) used.add(prev.id)
    return {
      id: prev?.id ?? newId(),
      name: s.name,
      description: s.description || undefined,
      unlockedAt: prev?.unlockedAt,
      icon: s.icon ?? undefined,
      iconLocked: s.iconLocked ?? undefined,
      apiName: s.apiName,
      hidden: s.hidden || undefined,
      percent: s.percent,
      // Steam rarely says which DLC an achievement comes from; when it
      // doesn't, a section set by hand is kept.
      group: s.group ?? prev?.group,
      grade: s.grade ?? prev?.grade,
    }
  })
  return [...merged, ...existing.filter((a) => !used.has(a.id))]
}

export interface AchievementSection {
  /** The section's name, or null for the base game. */
  group: string | null
  items: Achievement[]
  unlocked: number
}

/**
 * Splits achievements into the base game, then each section in the order
 * it first appears. Within a section: unlocked first (most recent first),
 * then locked by name.
 */
export function groupAchievements(list: Achievement[]): AchievementSection[] {
  const order: (string | null)[] = [null]
  for (const a of list) {
    const g = a.group?.trim() || null
    if (!order.includes(g)) order.push(g)
  }
  return order
    .map((group) => {
      const items = list.filter((a) => (a.group?.trim() || null) === group).sort((a, b) => {
        if (!!a.unlockedAt !== !!b.unlockedAt) return a.unlockedAt ? -1 : 1
        if (a.unlockedAt && b.unlockedAt) return b.unlockedAt.localeCompare(a.unlockedAt)
        return a.name.localeCompare(b.name)
      })
      return { group, items, unlocked: items.filter((a) => a.unlockedAt).length }
    })
    .filter((s) => s.items.length > 0)
}

export async function fetchSteamAchievements(appId: string, language: Language): Promise<SteamAchievement[]> {
  const r = await window.ipcRenderer.invoke('steam:achievements', Number(appId), steamLanguage(language)) as
    { ok: true; data: { achievements: SteamAchievement[] } } | { ok: false; error: string }
  if (!r?.ok) throw new Error(r && 'error' in r ? r.error : 'not available')
  return r.data.achievements
}
