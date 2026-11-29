// The roster of a gacha game: every character and weapon, with how many
// copies you have and the duplicate level that makes. Named pulls in the
// log count by themselves; stored units add what the log doesn't know
// (copies got another way, the right kind or rarity, notes).

import type { DupeRange, GachaBanner, GachaGame, GachaUnit, GachaUnitKind } from '../types/gacha'

export interface RosterEntry {
  /** Lower-case name, the entry's identity. */
  key: string
  name: string
  kind: GachaUnitKind
  rarity: number
  copies: number
  /** Copies that come from the pull log. */
  pulled: number
  /** First time it came out in the log. */
  firstDate?: string
  unit?: GachaUnit
}

export const unitKey = (name: string) => name.trim().toLowerCase()

/** Characters top out at 6 duplicate levels (C6), weapons at 5 (R5). */
export const MAX_LEVEL: Record<GachaUnitKind, number> = { character: 6, weapon: 5 }

export function dupeScaleOf(game: GachaGame): Record<GachaUnitKind, DupeRange> {
  return game.dupeScale ?? { character: { from: 0, max: MAX_LEVEL.character }, weapon: { from: 1, max: MAX_LEVEL.weapon } }
}

const WEAPON_WORDS = /weapon|light cone|w-engine|arma|cono/i

/** What a banner's pulls are: as set on the banner, else guessed from its name. */
export function bannerGives(banner: GachaBanner | undefined): GachaUnitKind {
  if (banner?.gives) return banner.gives
  return banner && WEAPON_WORDS.test(banner.name) ? 'weapon' : 'character'
}

export function buildRoster(game: GachaGame): RosterEntry[] {
  const byKey = new Map<string, RosterEntry>()
  const banners = new Map(game.banners.map((b) => [b.id, b]))
  for (const u of game.units ?? []) {
    byKey.set(unitKey(u.name), { key: unitKey(u.name), name: u.name, kind: u.kind, rarity: u.rarity, copies: u.baseCopies, pulled: 0, unit: u })
  }
  const pulls = [...game.pulls].sort((a, b) => a.createdAt - b.createdAt)
  for (const p of pulls) {
    if (p.baseline || !p.name?.trim() || p.rarity <= 0) continue
    const key = unitKey(p.name)
    let e = byKey.get(key)
    if (!e) {
      e = { key, name: p.name.trim(), kind: bannerGives(banners.get(p.bannerId)), rarity: p.rarity, copies: 0, pulled: 0 }
      byKey.set(key, e)
    }
    e.copies += 1
    e.pulled += 1
    if (!e.firstDate) e.firstDate = p.date
    if (!e.unit) e.rarity = Math.max(e.rarity, p.rarity)
  }
  return [...byKey.values()].filter((e) => e.copies > 0 || e.unit)
}

export interface DupeLevel {
  /** "C2", "R1"… or empty when there are no copies. */
  label: string
  /** Copies beyond the top level. */
  extra: number
  maxed: boolean
}

export function dupeLevel(game: GachaGame, e: RosterEntry): DupeLevel {
  if (e.copies <= 0) return { label: '', extra: 0, maxed: false }
  const names = game.dupeNames ?? { character: 'C', weapon: 'R' }
  // By default characters count from 0 (the first copy is C0) up to 6,
  // weapons from 1 (R1) up to 5; games can set their own range.
  const scale = dupeScaleOf(game)[e.kind]
  const max = scale.max
  const level = e.copies - 1 + scale.from
  const shown = Math.min(level, max)
  return { label: `${names[e.kind]}${shown}`, extra: Math.max(0, level - max), maxed: level >= max }
}

/** Sort: higher rarity first, then most copies, then name. */
export function sortRoster(list: RosterEntry[]): RosterEntry[] {
  return [...list].sort((a, b) => b.rarity - a.rarity || b.copies - a.copies || a.name.localeCompare(b.name))
}
