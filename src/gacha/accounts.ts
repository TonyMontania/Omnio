import type { GachaGame } from '../types/gacha'
import { t } from '../i18n'
import { presetOf } from './presets'

export const groupKey = (g: Pick<GachaGame, 'preset' | 'title'>) => g.preset ?? `custom:${g.title.trim().toLowerCase()}`

export interface GameGroup {
  key: string
  main: GachaGame
  accounts: GachaGame[]
}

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

export function accountLabel(g: GachaGame): string {
  const parts = [g.account?.trim(), g.server ? t(serverName(g)) : '', g.uid].filter(Boolean)
  return parts.length ? parts.join(' · ') : t('Main account')
}

export const idLabel = (game: Pick<GachaGame, 'preset'>) => t(presetOf(game)?.uid.label ?? 'UID')

export const idIsNumber = (game: Pick<GachaGame, 'preset'>) => !!presetOf(game)?.uid.digits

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

export function friendProblem(game: Pick<GachaGame, 'preset'>, code: string): string | null {
  const v = code.trim()
  const preset = presetOf(game)
  const friend = preset?.friend
  if (!v || !preset || !friend || friend.pattern.test(v)) return null
  return t('That doesn\'t look like a {id} from {game}.', { game: preset.title, id: t(friend.label) })
}

export function accountIds(g: GachaGame): string {
  const friend = presetOf(g)?.friend?.label
  return [g.uid ? `${idLabel(g)} ${g.uid}` : '', g.friendCode ? `${t(friend ?? 'Friend code')} ${g.friendCode}` : ''].filter(Boolean).join(' · ')
}

export function clashes(accounts: GachaGame[], self: string | undefined, server: string, uid: string): GachaGame | undefined {
  const s = server.trim().toLowerCase()
  const u = uid.trim()
  return accounts.find((a) => a.id !== self && (a.server ?? '').toLowerCase() === s && (a.uid ?? '') === u)
}
