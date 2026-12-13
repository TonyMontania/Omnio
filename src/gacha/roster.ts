// The roster of a gacha game: every character and weapon, with how many
// copies you have and the duplicate level that makes. Named pulls in the
// log count by themselves; stored units add what the log doesn't know
// (copies got another way, the right kind or rarity, notes).

import type { DupeRange, GachaBanner, GachaGame, GachaUnit, GachaUnitKind } from '../types/gacha'
import { t } from '../i18n'
import { presetOf } from './presets'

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
  /** Last time it came out in the log. */
  lastDate?: string
  unit?: GachaUnit
}

export const unitKey = (name: string) => name.trim().toLowerCase()

/** Characters top out at 6 duplicate levels (C6), weapons at 5 (R5). */
export const MAX_LEVEL: Record<GachaUnitKind, number> = { character: 6, weapon: 5, bangboo: 5 }

export function dupeScaleOf(game: GachaGame): Record<GachaUnitKind, DupeRange> {
  const s = game.dupeScale ?? { character: { from: 0, max: MAX_LEVEL.character }, weapon: { from: 1, max: MAX_LEVEL.weapon } }
  return { character: s.character, weapon: s.weapon, bangboo: s.bangboo ?? s.weapon }
}

/** The prefix of each kind's duplicate levels (C, R…). */
export function dupeNamesOf(game: GachaGame): Record<GachaUnitKind, string> {
  const n = game.dupeNames ?? { character: 'C', weapon: 'R' }
  return { character: n.character, weapon: n.weapon, bangboo: n.bangboo ?? n.weapon }
}

const WEAPON_WORDS = /weapon|light cone|w-engine|arma|cono/i

/** What a banner's pulls are: as set on the banner, else guessed from its name. */
export function bannerGives(banner: GachaBanner | undefined): GachaUnitKind {
  if (banner?.gives) return banner.gives
  if (banner && /bangboo/i.test(banner.name)) return 'bangboo'
  return banner && WEAPON_WORDS.test(banner.name) ? 'weapon' : 'character'
}

/**
 * What the game calls a kind: "Operator", "Resonator", "Light Cone",
 * "W-Engine"… or "Character" / "Weapon" / "Bangboo", translated.
 */
export function kindLabel(kind: GachaUnitKind, game?: Pick<GachaGame, 'preset'>): string {
  const own = presetOf(game)?.names?.[kind]?.one
  return t(own ?? (kind === 'weapon' ? 'Weapon' : kind === 'bangboo' ? 'Bangboo' : 'Character'))
}
export function kindsLabel(kind: GachaUnitKind, game?: Pick<GachaGame, 'preset'>): string {
  const own = presetOf(game)?.names?.[kind]?.many
  return t(own ?? (kind === 'weapon' ? 'Weapons' : kind === 'bangboo' ? 'Bangboo' : 'Characters'))
}

/**
 * What the game's banners can give: its preset says (Arknights has only
 * operators); other games have characters and weapons, plus Bangboo when
 * a banner gives them or one is on the roster.
 */
export function kindsOf(game: GachaGame): GachaUnitKind[] {
  const preset = presetOf(game)
  if (preset) return preset.kinds
  const bangboo = game.banners.some((b) => bannerGives(b) === 'bangboo') || (game.units ?? []).some((u) => u.kind === 'bangboo')
  return bangboo ? ['character', 'weapon', 'bangboo'] : ['character', 'weapon']
}

/** Whether the game has Bangboo. */
export const hasBangboo = (game: GachaGame) => kindsOf(game).includes('bangboo')

/** Rarities a kind comes in, highest first. */
export function raritiesOf(game: GachaGame, kind: GachaUnitKind): number[] {
  const own = presetOf(game)?.rarities[kind]
  if (own) return own
  const top = Math.max(5, ...game.banners.map((b) => b.topRarity))
  return top >= 6 ? [6, 5, 4, 3] : [5, 4, 3]
}

/**
 * The colour class of a rarity: r5 or r6 for the top, r4 for the one
 * below. Games whose top is lower (NIKKE's SSR is 3) are moved up to match.
 */
export function rarityClass(game: Pick<GachaGame, 'preset'> | undefined, rarity: number): string {
  const top = Math.max(...(presetOf(game)?.rarities.character ?? [5]))
  return `r${Math.min(6, Math.max(1, rarity + (top < 5 ? 5 - top : 0)))}`
}

/** "5★", or the game's letter for it (Zenless Zone Zero's S, A, B). */
export const rarityLabel = (game: Pick<GachaGame, 'preset'> | undefined, rarity: number) => presetOf(game)?.ranks?.[rarity] ?? `${rarity}★`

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
    if (!e.lastDate || p.date > e.lastDate) e.lastDate = p.date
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
  // Games that raise characters with shards show the star level instead.
  const st = starState(game, e)
  if (st) return { label: `★${st.stars}`, extra: 0, maxed: st.maxed }
  // By default characters count from 0 (the first copy is C0) up to 6,
  // weapons from 1 (R1) up to 5; games can set their own range.
  const scale = dupeScaleOf(game)[e.kind]
  const max = scale.max
  const level = e.copies - 1 + scale.from
  const shown = Math.min(level, max)
  return { label: dupeText(game, e.kind, shown), extra: Math.max(0, level - max), maxed: level >= max }
}

export interface StarState {
  stars: number
  /** The character's rarity: where its stars start. */
  from: number
  max: number
  shards: number
  /** Shards the next star takes; none at the top. */
  need?: number
  maxed: boolean
  /** What the game calls the shards. */
  shard: string
}

/**
 * Where a character stands in a game that raises stars with shards
 * (Make Drama's Memories): its star level, from its rarity up to the
 * top, and the shards on hand against the next step. Null in games
 * that count copies, and for weapons.
 */
export function starState(game: GachaGame, e: Pick<RosterEntry, 'kind' | 'rarity' | 'unit'>): StarState | null {
  const s = game.starScale
  if (!s || e.kind !== 'character') return null
  const from = Math.min(e.rarity, s.max)
  const stars = Math.min(s.max, Math.max(from, e.unit?.stars ?? from))
  const need = stars < s.max ? s.costs[stars - 1] : undefined
  return { stars, from, max: s.max, shards: Math.max(0, e.unit?.shards ?? 0), need: need && need > 0 ? need : undefined, maxed: stars >= s.max, shard: s.shard }
}

/** Shards still to gather to reach the top from where the character is. */
export function shardsToTop(game: GachaGame, st: StarState): number {
  const costs = game.starScale?.costs ?? []
  let n = 0
  for (let star = st.stars; star < st.max; star++) n += costs[star - 1] ?? 0
  return Math.max(0, n - st.shards)
}

/** One duplicate level the game's way: "C2", "R1", NIKKE's "LB3" or "Core 2". */
export function dupeText(game: GachaGame, kind: GachaUnitKind, level: number): string {
  const own = kind === 'character' ? presetOf(game)?.dupeLabel : undefined
  return own ? own(level) : `${dupeNamesOf(game)[kind]}${level}`
}

export type RosterSort = 'rarity' | 'copies' | 'recent' | 'name' | 'element'
export const ROSTER_SORTS: RosterSort[] = ['rarity', 'copies', 'recent', 'name', 'element']

const elementOf = (e: RosterEntry) => e.unit?.info?.attributes.find((a) => a.kind === 'element')?.value ?? ''
const recentOf = (e: RosterEntry) => e.lastDate ?? (e.unit ? new Date(e.unit.createdAt).toISOString().slice(0, 10) : '')

/**
 * Sort: by default higher rarity first, then most copies, then name.
 * Other orders fall back to that one for ties.
 */
export function sortRoster(list: RosterEntry[], by: RosterSort = 'rarity'): RosterEntry[] {
  const base = (a: RosterEntry, b: RosterEntry) => b.rarity - a.rarity || b.copies - a.copies || a.name.localeCompare(b.name)
  const first: Record<RosterSort, (a: RosterEntry, b: RosterEntry) => number> = {
    rarity: () => 0,
    copies: (a, b) => b.copies - a.copies,
    recent: (a, b) => recentOf(b).localeCompare(recentOf(a)),
    name: (a, b) => a.name.localeCompare(b.name),
    // Entries without an element go last.
    element: (a, b) => (!elementOf(a) ? 1 : 0) - (!elementOf(b) ? 1 : 0) || elementOf(a).localeCompare(elementOf(b)),
  }
  return [...list].sort((a, b) => first[by](a, b) || base(a, b))
}
