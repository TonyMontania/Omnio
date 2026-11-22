// Achievement progress from the player's own accounts: which achievements
// are unlocked and exactly when. Steam (handlers/fetchers.rs →
// steam_player_achievements) adds unlock times to a list imported from
// Steam; RetroAchievements (ra_game_progress) brings the list and the
// progress in one go. The source is told apart by Steam's internal names:
// RetroAchievements entries are stored as "ra:<game>:<id>".

import type { Settings } from '../app/settings'
import type { Achievement, StoreLink } from '../types'
import type { Language } from '../i18n'
import { fetchSteamAchievements, mergeSteamAchievements, steamAppIdFromLinks, type SteamAchievement } from './steamAchievements'

export type AchievementAccounts = Pick<Settings, 'steamApiKey' | 'steamProfile' | 'raUsername' | 'raApiKey'>

export interface SteamUnlock {
  apiName: string
  achieved: boolean
  /** Unix seconds; 0 when Steam has no date. */
  unlockTime: number
}

export function hasSteamAccount(a: AchievementAccounts | undefined): boolean {
  return !!a?.steamApiKey?.trim() && !!a.steamProfile?.trim()
}

export function hasRaAccount(a: AchievementAccounts | undefined): boolean {
  return !!a?.raUsername?.trim() && !!a.raApiKey?.trim()
}

/** A RetroAchievements game id from a game URL or a bare number. */
export function parseRaGameId(input: string): string | null {
  const text = input.trim()
  if (/^\d+$/.test(text)) return text
  return text.match(/retroachievements\.org\/game\/(\d+)/i)?.[1] ?? null
}

/** The RetroAchievements game a list was imported from, if any. */
export function raGameIdFrom(list: Achievement[]): string | null {
  for (const a of list) {
    const m = a.apiName?.match(/^ra:(\d+):/)
    if (m) return m[1]
  }
  return null
}

/**
 * Applies Steam's unlocks: an achievement Steam reports as unlocked gets
 * its exact unlock time. One Steam reports as locked keeps a date set by
 * hand (it may have been earned on another copy of the game).
 */
export function applySteamUnlocks(list: Achievement[], unlocks: SteamUnlock[]): Achievement[] {
  const byApi = new Map(unlocks.map((u) => [u.apiName, u]))
  return list.map((a) => {
    const u = a.apiName ? byApi.get(a.apiName) : undefined
    if (!u?.achieved) return a
    const at = u.unlockTime > 0 ? new Date(u.unlockTime * 1000).toISOString() : (a.unlockedAt ?? new Date().toISOString())
    return a.unlockedAt === at ? a : { ...a, unlockedAt: at }
  })
}

/** Same rule for a RetroAchievements list that already carries unlock dates. */
export function applyRaUnlocks(list: Achievement[], fetched: (SteamAchievement & { unlockedAt?: string | null })[]): Achievement[] {
  const byApi = new Map(fetched.map((f) => [f.apiName, f]))
  return list.map((a) => {
    const f = a.apiName ? byApi.get(a.apiName) : undefined
    return f?.unlockedAt && a.unlockedAt !== f.unlockedAt ? { ...a, unlockedAt: f.unlockedAt } : a
  })
}

export class AchievementSyncError extends Error {
  constructor(readonly code: 'missing-account' | 'invalid-key' | 'not-public' | 'no-source' | 'other', message: string) {
    super(message)
  }
}

function toSyncError(message: string): AchievementSyncError {
  if (message === 'missing-account') return new AchievementSyncError('missing-account', message)
  if (message === 'invalid-key') return new AchievementSyncError('invalid-key', message)
  if (/not public/i.test(message)) return new AchievementSyncError('not-public', message)
  return new AchievementSyncError('other', message)
}

async function steamUnlocks(appId: string, accounts: AchievementAccounts): Promise<SteamUnlock[]> {
  const r = await window.ipcRenderer.invoke('steam:player-achievements', accounts.steamApiKey?.trim(), accounts.steamProfile?.trim(), Number(appId)) as
    { ok: true; data: { unlocks: SteamUnlock[] } } | { ok: false; error: string }
  if (!r?.ok) throw toSyncError(r && 'error' in r ? r.error : 'not available')
  return r.data.unlocks
}

async function raProgress(gameId: string, accounts: AchievementAccounts) {
  const r = await window.ipcRenderer.invoke('ra:game-progress', accounts.raUsername?.trim(), accounts.raApiKey?.trim(), Number(gameId)) as
    { ok: true; data: { achievements: (SteamAchievement & { unlockedAt?: string | null })[] } } | { ok: false; error: string }
  if (!r?.ok) throw toSyncError(r && 'error' in r ? r.error : 'not available')
  return r.data.achievements
}

/** Imports (or refreshes) a game's list from RetroAchievements, with the player's unlocks. */
export async function importFromRetroAchievements(list: Achievement[], gameId: string, accounts: AchievementAccounts): Promise<Achievement[]> {
  const fetched = await raProgress(gameId, accounts)
  return applyRaUnlocks(mergeSteamAchievements(list, fetched, () => crypto.randomUUID()), fetched)
}

/**
 * Brings a game's unlocks up to date from whichever account it's linked
 * to: RetroAchievements when the list came from there, otherwise Steam
 * (importing Steam's list first when there isn't one yet).
 */
export async function syncAchievementUnlocks(
  list: Achievement[], storeLinks: StoreLink[] | undefined, accounts: AchievementAccounts, language: Language,
): Promise<Achievement[]> {
  const raGame = raGameIdFrom(list)
  if (raGame) {
    if (!hasRaAccount(accounts)) throw new AchievementSyncError('missing-account', 'missing-account')
    return importFromRetroAchievements(list, raGame, accounts)
  }
  const appId = steamAppIdFromLinks(storeLinks)
  if (!appId) throw new AchievementSyncError('no-source', 'no-source')
  if (!hasSteamAccount(accounts)) throw new AchievementSyncError('missing-account', 'missing-account')
  const base = list.some((a) => a.apiName) ? list : mergeSteamAchievements(list, await fetchSteamAchievements(appId, language), () => crypto.randomUUID())
  return applySteamUnlocks(base, await steamUnlocks(appId, accounts))
}

/** True when the two lists differ in what's unlocked or what they hold. */
export function achievementsChanged(a: Achievement[], b: Achievement[]): boolean {
  if (a.length !== b.length) return true
  return a.some((x, i) => x.id !== b[i].id || x.unlockedAt !== b[i].unlockedAt || x.name !== b[i].name)
}

/** What to tell the user when a sync fails. */
export function syncErrorText(e: unknown, t: (s: string, v?: Record<string, unknown>) => string): string {
  if (e instanceof AchievementSyncError) {
    if (e.code === 'missing-account') return t('Add your account in Settings → Integrations first.')
    if (e.code === 'invalid-key') return t('The API key was rejected. Check it in Settings → Integrations.')
    if (e.code === 'not-public') return t('Your Steam profile\'s game details are private. Set them to public in Steam\'s privacy settings.')
    if (e.code === 'no-source') return t('Add the game\'s Steam store link first.')
  }
  return t('Sync failed: {error}', { error: e instanceof Error ? e.message : String(e) })
}
