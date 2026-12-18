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
  group?: string | null
  grade?: TrophyGrade | null
  points?: number | null
  retroPoints?: number | null
  kind?: string | null
}

export function isSpoiler(achievement: Achievement): boolean {
  return !!achievement.hidden && !achievement.unlockedAt && !!achievement.description
}

export function steamLanguage(language: Language): string {
  return STEAM_LANGUAGES[language]
}

const STEAM_LANGUAGES: Record<Language, string> = {
  en: 'english',
  es: 'spanish',
  pt: 'brazilian',
  fr: 'french',
}

export function parseSteamAppId(input: string): string | null {
  const text = input.trim()
  if (/^\d+$/.test(text)) return text
  return text.match(/(?:store\.steampowered\.com|steamcommunity\.com)\/(?:app|stats|achievements)\/(\d+)/i)?.[1] ?? null
}

export function steamAppIdFromLinks(links: StoreLink[] | undefined): string | null {
  for (const link of links ?? []) {
    const id = parseSteamAppId(link.url)
    if (id) return id
  }
  return null
}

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
      group: s.group ?? prev?.group,
      grade: s.grade ?? prev?.grade,
      points: s.points ?? prev?.points,
      retroPoints: s.retroPoints ?? prev?.retroPoints,
      kind: s.kind ?? prev?.kind,
    }
  })
  return [...merged, ...existing.filter((a) => !used.has(a.id))]
}

export interface AchievementSection {
  group: string | null
  items: Achievement[]
  unlocked: number
}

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
