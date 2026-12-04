// A game shows once, however many accounts it has: one record per
// account (server and UID), each with its own log, roster and plan.
// Preset games group by preset; other games by their name.

import type { GachaGame } from '../types/gacha'
import { t } from '../i18n'
import { presetOf } from './presets'

export const groupKey = (g: Pick<GachaGame, 'preset' | 'title'>) => g.preset ?? `custom:${g.title.trim().toLowerCase()}`

export interface GameGroup {
  key: string
  /** The first account: the game's name, colour and art come from it. */
  main: GachaGame
  accounts: GachaGame[]
}

/** Games as they show in the picker, in the order they were added. */
export function groupGames(games: GachaGame[]): GameGroup[] {
  const byKey = new Map<string, GameGroup>()
  for (const g of [...games].sort((a, b) => a.createdAt - b.createdAt)) {
    const k = groupKey(g)
    const group = byKey.get(k)
    if (group) group.accounts.push(g)
    else byKey.set(k, { key: k, main: g, accounts: [g] })
  }
  return [...byKey.values()]
}

export const serverName = (g: Pick<GachaGame, 'preset' | 'server'>) =>
  presetOf(g)?.servers.find((s) => s.id === g.server)?.name ?? g.server ?? ''

/** "Asia · 812345678", the account's name, or "Main account". */
export function accountLabel(g: GachaGame): string {
  const parts = [g.account?.trim(), g.server ? t(serverName(g)) : '', g.uid].filter(Boolean)
  return parts.length ? parts.join(' · ') : t('Main account')
}

/** What the game calls the account's id: "UID" unless it says otherwise. */
export const idLabel = (game: Pick<GachaGame, 'preset'>) => t(presetOf(game)?.uid.label ?? 'UID')

/** Whether the game's id is only digits (a number pad on phones). */
export const idIsNumber = (game: Pick<GachaGame, 'preset'>) => !!presetOf(game)?.uid.digits

/** Why an id can't be used for this game, or null when it's fine. Empty is fine. */
export function uidProblem(game: Pick<GachaGame, 'preset'>, uid: string): string | null {
  const v = uid.trim()
  if (!v) return null
  const preset = presetOf(game)
  if (!preset) return null
  const id = idLabel(game)
  const { digits, pattern } = preset.uid
  if (pattern && !pattern.test(v)) return t('That doesn\'t look like a {id} from {game}.', { game: preset.title, id })
  if (!digits) return null
  if (!/^\d+$/.test(v)) return t('A {game} {id} has only digits.', { game: preset.title, id })
  const [min, max] = digits
  if (v.length < min || v.length > max) {
    return min === max
      ? t('A {game} {id} has {n} digits.', { game: preset.title, id, n: min })
      : t('A {game} {id} has {min} to {max} digits.', { game: preset.title, id, min, max })
  }
  return null
}

/** Why a friend code can't be used for this game, or null when it's fine. Empty is fine. */
export function friendProblem(game: Pick<GachaGame, 'preset'>, code: string): string | null {
  const v = code.trim()
  const preset = presetOf(game)
  const friend = preset?.friend
  if (!v || !preset || !friend || friend.pattern.test(v)) return null
  return t('That doesn\'t look like a {id} from {game}.', { game: preset.title, id: t(friend.label) })
}

/** "UID 812345678 · Friend ID Doctor#1234", for copying. */
export function accountIds(g: GachaGame): string {
  const friend = presetOf(g)?.friend?.label
  return [g.uid ? `${idLabel(g)} ${g.uid}` : '', g.friendCode ? `${t(friend ?? 'Friend code')} ${g.friendCode}` : ''].filter(Boolean).join(' · ')
}

/** Another account of the group already on this server with this UID. */
export function clashes(accounts: GachaGame[], self: string | undefined, server: string, uid: string): GachaGame | undefined {
  const s = server.trim().toLowerCase()
  const u = uid.trim()
  return accounts.find((a) => a.id !== self && (a.server ?? '').toLowerCase() === s && (a.uid ?? '') === u)
}
