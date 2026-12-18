import type { DupeRange, GachaBanner, GachaGame, GachaUnit, GachaUnitKind } from '../types/gacha'
import { t } from '../i18n'
import { presetOf } from './presets'

export interface RosterEntry {
  key: string
  name: string
  kind: GachaUnitKind
  rarity: number
  copies: number
  pulled: number
  firstDate?: string
  lastDate?: string
  unit?: GachaUnit
}

export const unitKey = (name: string) => name.trim().toLowerCase()

export const MAX_LEVEL: Record<GachaUnitKind, number> = { character: 6, weapon: 5, bangboo: 5 }

export function dupeScaleOf(game: GachaGame): Record<GachaUnitKind, DupeRange> {
  const s = game.dupeScale ?? { character: { from: 0, max: MAX_LEVEL.character }, weapon: { from: 1, max: MAX_LEVEL.weapon } }
  return { character: s.character, weapon: s.weapon, bangboo: s.bangboo ?? s.weapon }
}

export function dupeNamesOf(game: GachaGame): Record<GachaUnitKind, string> {
  const n = game.dupeNames ?? { character: 'C', weapon: 'R' }
  return { character: n.character, weapon: n.weapon, bangboo: n.bangboo ?? n.weapon }
}

const WEAPON_WORDS = /weapon|light cone|w-engine|arma|cono/i

export function bannerGives(banner: GachaBanner | undefined): GachaUnitKind {
  if (banner?.gives) return banner.gives
  if (banner && /bangboo/i.test(banner.name)) return 'bangboo'
  return banner && WEAPON_WORDS.test(banner.name) ? 'weapon' : 'character'
}

export function kindLabel(kind: GachaUnitKind, game?: Pick<GachaGame, 'preset'>): string {
  const own = presetOf(game)?.names?.[kind]?.one
  return t(own ?? (kind === 'weapon' ? 'Weapon' : kind === 'bangboo' ? 'Bangboo' : 'Character'))
}
export function kindsLabel(kind: GachaUnitKind, game?: Pick<GachaGame, 'preset'>): string {
  const own = presetOf(game)?.names?.[kind]?.many
  return t(own ?? (kind === 'weapon' ? 'Weapons' : kind === 'bangboo' ? 'Bangboo' : 'Characters'))
}

export function kindsOf(game: GachaGame): GachaUnitKind[] {
  const preset = presetOf(game)
  if (preset) return preset.kinds
  const bangboo = game.banners.some((b) => bannerGives(b) === 'bangboo') || (game.units ?? []).some((u) => u.kind === 'bangboo')
  return bangboo ? ['character', 'weapon', 'bangboo'] : ['character', 'weapon']
}

export function raritiesOf(game: GachaGame, kind: GachaUnitKind): number[] {
  const own = presetOf(game)?.rarities[kind]
  if (own) return own
  const top = Math.max(5, ...game.banners.map((b) => b.topRarity))
  return top >= 6 ? [6, 5, 4, 3] : [5, 4, 3]
}

export function rarityClass(game: Pick<GachaGame, 'preset'> | undefined, rarity: number): string {
  const top = Math.max(...(presetOf(game)?.rarities.character ?? [5]))
  return `r${Math.min(6, Math.max(1, rarity + (top < 5 ? 5 - top : 0)))}`
}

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
  label: string
  extra: number
  maxed: boolean
  value: number
  max: number
}

export function dupeLevel(game: GachaGame, e: RosterEntry): DupeLevel {
  const scale = dupeScaleOf(game)[e.kind]
  if (e.copies <= 0) return { label: '', extra: 0, maxed: false, value: -1, max: scale.max }
  const st = starState(game, e)
  if (st) return { label: `★${st.stars}`, extra: 0, maxed: st.maxed, value: st.stars, max: st.max }
  const max = scale.max
  const level = e.copies - 1 + scale.from
  const shown = Math.min(level, max)
  return { label: dupeText(game, e.kind, shown), extra: Math.max(0, level - max), maxed: level >= max, value: shown, max }
}

export interface StarState {
  stars: number
  from: number
  max: number
  shards: number
  need?: number
  maxed: boolean
  shard: string
}

export function starState(game: GachaGame, e: Pick<RosterEntry, 'kind' | 'rarity' | 'unit'>): StarState | null {
  const s = game.starScale
  if (!s || e.kind !== 'character') return null
  const from = Math.min(e.rarity, s.max)
  const stars = Math.min(s.max, Math.max(from, e.unit?.stars ?? from))
  const need = stars < s.max ? s.costs[stars - 1] : undefined
  return { stars, from, max: s.max, shards: Math.max(0, e.unit?.shards ?? 0), need: need && need > 0 ? need : undefined, maxed: stars >= s.max, shard: s.shard }
}

export function shardsToTop(game: GachaGame, st: StarState): number {
  const costs = game.starScale?.costs ?? []
  let n = 0
  for (let star = st.stars; star < st.max; star++) n += costs[star - 1] ?? 0
  return Math.max(0, n - st.shards)
}

export function dupeText(game: GachaGame, kind: GachaUnitKind, level: number): string {
  const own = kind === 'character' ? presetOf(game)?.dupeLabel : undefined
  return own ? own(level) : `${dupeNamesOf(game)[kind]}${level}`
}

export type RosterSort = 'rarity' | 'copies' | 'recent' | 'name' | 'element'
export const ROSTER_SORTS: RosterSort[] = ['rarity', 'copies', 'recent', 'name', 'element']

const elementOf = (e: RosterEntry) => e.unit?.info?.attributes.find((a) => a.kind === 'element')?.value ?? ''
const recentOf = (e: RosterEntry) => e.lastDate ?? (e.unit ? new Date(e.unit.createdAt).toISOString().slice(0, 10) : '')

export function sortRoster(list: RosterEntry[], by: RosterSort = 'rarity'): RosterEntry[] {
  const base = (a: RosterEntry, b: RosterEntry) => b.rarity - a.rarity || b.copies - a.copies || a.name.localeCompare(b.name)
  const first: Record<RosterSort, (a: RosterEntry, b: RosterEntry) => number> = {
    rarity: () => 0,
    copies: (a, b) => b.copies - a.copies,
    recent: (a, b) => recentOf(b).localeCompare(recentOf(a)),
    name: (a, b) => a.name.localeCompare(b.name),
    element: (a, b) => (!elementOf(a) ? 1 : 0) - (!elementOf(b) ? 1 : 0) || elementOf(a).localeCompare(elementOf(b)),
  }
  return [...list].sort((a, b) => first[by](a, b) || base(a, b))
}

export interface KnownUnit { id: string; name: string; kind: GachaUnitKind; rarity: number }

export function matchCatalog(game: GachaGame, catalog: KnownUnit[]): GachaUnit[] | null {
  if (catalog.length === 0) return null
  const byName = new Map(catalog.map((c) => [unitKey(c.name), c]))
  const units = [...(game.units ?? [])]
  let changed = false
  for (const e of buildRoster(game)) {
    const hit = byName.get(e.key)
    if (!hit || hit.kind !== e.kind) continue
    const u = e.unit
    const wrongSource = !!u?.sourceId && u.sourceId !== hit.id
    if (hit.rarity === e.rarity && u?.sourceId === hit.id) continue
    changed = true
    if (!u) {
      units.push({ id: crypto.randomUUID(), name: e.name, kind: e.kind, rarity: hit.rarity, baseCopies: 0, sourceId: hit.id, createdAt: Date.now() })
      continue
    }
    const fixed: GachaUnit = { ...u, rarity: hit.rarity, sourceId: hit.id }
    if (wrongSource) {
      fixed.info = undefined
      if (u.portrait && u.portrait === u.info?.portrait) fixed.portrait = undefined
    }
    units[units.indexOf(u)] = fixed
  }
  return changed ? units : null
}
