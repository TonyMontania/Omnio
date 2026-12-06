// Achievement progress from the player's own accounts: which achievements
// are unlocked and exactly when. Steam (handlers/fetchers.rs →
// steam_player_achievements) adds unlock times to a list imported from
// Steam; RetroAchievements (ra_game_progress) brings the list and the
// progress in one go. The source is told apart by Steam's internal names:
// RetroAchievements entries are stored as "ra:<game>:<id>", PlayStation
// trophies as "psn:<game>@<service>:<id>" and Xbox achievements as
// "xbox:<title>:<id>" (handlers/console_achievements.rs).

import type { Settings } from '../app/settings'
import type { Achievement, StoreLink } from '../types'
import type { Language } from '../i18n'
import { fetchSteamAchievements, mergeSteamAchievements, steamAppIdFromLinks, type SteamAchievement } from './steamAchievements'

export type AchievementAccounts = Pick<Settings, 'steamApiKey' | 'steamProfile' | 'raUsername' | 'raApiKey' | 'psnNpsso' | 'xboxApiKey'>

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

export function hasPsnAccount(a: AchievementAccounts | undefined): boolean {
  return !!a?.psnNpsso?.trim()
}

export function hasXboxAccount(a: AchievementAccounts | undefined): boolean {
  return !!a?.xboxApiKey?.trim()
}

export type ConsoleKind = 'psn' | 'xbox'

/** A game with trophies / achievements on the player's console account. */
export interface ConsoleGame {
  id: string
  name: string
  platform?: string
  /** PlayStation only: "trophy" before PS5, "trophy2" on PS5. */
  service?: string
  earned?: number
  total?: number
}

/** The PlayStation game a list was imported from, if any. */
export function psnGameFrom(list: Achievement[]): { id: string; service: string } | null {
  for (const a of list) {
    const m = a.apiName?.match(/^psn:([^@:]+)@([^:]*):/)
    if (m) return { id: m[1], service: m[2] }
  }
  return null
}

/** The Xbox title a list was imported from, if any. */
export function xboxGameFrom(list: Achievement[]): string | null {
  for (const a of list) {
    const m = a.apiName?.match(/^xbox:([^:]+):/)
    if (m) return m[1]
  }
  return null
}

const simplify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

/** Titles that look like `title` first (exact, then containing it), the rest by name. */
export function rankConsoleGames(games: ConsoleGame[], title: string): ConsoleGame[] {
  const want = simplify(title)
  const score = (g: ConsoleGame) => {
    const name = simplify(g.name)
    if (!want) return 2
    if (name === want) return 0
    return name.includes(want) || want.includes(name) ? 1 : 2
  }
  return [...games].sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name))
}

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string }

/** The games on the player's PlayStation or Xbox account. */
export async function consoleGames(kind: ConsoleKind, accounts: AchievementAccounts): Promise<ConsoleGame[]> {
  const r = (kind === 'psn'
    ? await window.ipcRenderer.invoke('psn:titles', accounts.psnNpsso?.trim())
    : await window.ipcRenderer.invoke('xbox:titles', accounts.xboxApiKey?.trim())) as Envelope<{ titles: ConsoleGame[] }>
  if (!r?.ok) throw toSyncError(r && 'error' in r ? r.error : 'not available')
  return r.data.titles.filter((g) => g.id && g.name)
}

/** Imports (or refreshes) a game's trophies / achievements from a console account, with the player's unlocks. */
export async function importFromConsole(
  list: Achievement[], kind: ConsoleKind, game: { id: string; service?: string }, accounts: AchievementAccounts, language: Language,
): Promise<Achievement[]> {
  const lang = LANGUAGE_TAGS[language]
  const r = (kind === 'psn'
    ? await window.ipcRenderer.invoke('psn:trophies', accounts.psnNpsso?.trim(), game.id, game.service ?? '', lang)
    : await window.ipcRenderer.invoke('xbox:achievements', accounts.xboxApiKey?.trim(), game.id, lang)) as
    Envelope<{ achievements: (SteamAchievement & { unlockedAt?: string | null })[] }>
  if (!r?.ok) throw toSyncError(r && 'error' in r ? r.error : 'not available')
  const fetched = r.data.achievements
  return applyRaUnlocks(mergeSteamAchievements(list, fetched, () => crypto.randomUUID()), fetched)
}

const LANGUAGE_TAGS: Record<Language, string> = { en: 'en-US', es: 'es-ES', pt: 'pt-BR', fr: 'fr-FR' }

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
  const psnGame = psnGameFrom(list)
  if (psnGame) {
    if (!hasPsnAccount(accounts)) throw new AchievementSyncError('missing-account', 'missing-account')
    return importFromConsole(list, 'psn', psnGame, accounts, language)
  }
  const xboxGame = xboxGameFrom(list)
  if (xboxGame) {
    if (!hasXboxAccount(accounts)) throw new AchievementSyncError('missing-account', 'missing-account')
    return importFromConsole(list, 'xbox', { id: xboxGame }, accounts, language)
  }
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
    if (e.code === 'invalid-key') return t('The API key or token was rejected. Check it in Settings → Integrations.')
    if (e.code === 'not-public') return t('Your Steam profile\'s game details are private. Set them to public in Steam\'s privacy settings.')
    if (e.code === 'no-source') return t('Add the game\'s Steam store link first.')
  }
  return t('Sync failed: {error}', { error: e instanceof Error ? e.message : String(e) })
}
