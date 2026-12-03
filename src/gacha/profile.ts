// An account's characters from its in-game profile, through Enka.Network:
// Genshin Impact, Honkai: Star Rail and Zenless Zone Zero share the
// characters their players put on show (the profile's showcase), with
// their level, duplicate level and weapon. Only the UID is needed; what
// isn't on show stays as logged.
//
// Ids are matched against the game's list (catalog.ts) for Genshin Impact
// and Star Rail; Zenless Zone Zero's come with Enka's own name tables.

import type { GachaGame, GachaUnit, GachaUnitKind } from '../types/gacha'
import { loadCatalog, type CatalogEntry } from './catalog'
import { buildRoster, dupeScaleOf, unitKey } from './roster'

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
const num = (v: unknown): number => Number(v) || 0

export const PROFILE_SOURCE = 'enka.network'
const ENKA_URL: Record<string, (uid: string) => string> = {
  genshin: (uid) => `https://enka.network/api/uid/${uid}/`,
  hsr: (uid) => `https://enka.network/api/hsr/uid/${uid}/`,
  zzz: (uid) => `https://enka.network/api/zzz/uid/${uid}`,
}
const ZZZ_STORE = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/zzz/'

/** Whether the game's profile can be read. */
export const hasProfile = (preset: string | undefined) => !!preset && preset in ENKA_URL

/** One unit as the profile shows it. `dupe` is on the game's scale (C0–C6, R1–R5…). */
export interface ProfileUnit {
  name: string
  kind: GachaUnitKind
  rarity: number
  sourceId?: string
  level: number
  dupe: number
}

/** Catalog entries by id. */
const byId = (list: CatalogEntry[]) => new Map(list.map((e) => [e.id, e]))

// Genshin Impact's Traveler: the skill set's last digit is the element.
const TRAVELER_ELEMENT: Record<string, string> = { 2: 'pyro', 3: 'hydro', 4: 'anemo', 5: 'cryo', 6: 'geo', 7: 'electro', 8: 'dendro' }

/** Genshin Impact's showcase: constellations are the talents unlocked, refinement the affix plus one. */
export function readGenshinProfile(data: Json, chars: CatalogEntry[], weapons: CatalogEntry[]): ProfileUnit[] {
  const c = byId(chars)
  const w = byId(weapons)
  const out: ProfileUnit[] = []
  for (const a of arr(data.avatarInfoList).map(obj)) {
    let id = str(a.avatarId)
    if (id === '10000005' || id === '10000007') {
      const element = TRAVELER_ELEMENT[str(a.skillDepotId).slice(-1)]
      // Either Traveler of that element: the list may keep only one of the two.
      id = element ? (c.has(`${id}-${element}`) ? `${id}-${element}` : [...c.keys()].find((k) => /^1000000[57]-/.test(k) && k.endsWith(`-${element}`)) ?? '') : ''
    }
    const entry = c.get(id)
    if (entry) {
      out.push({ name: entry.name, kind: 'character', rarity: entry.rarity, sourceId: entry.id, level: num(obj(obj(a.propMap)['4001']).val), dupe: arr(a.talentIdList).length })
    }
    const weapon = arr(a.equipList).map(obj).find((e) => e.weapon)
    const we = weapon && w.get(str(weapon.itemId))
    if (weapon && we) {
      const affix = Object.values(obj(obj(weapon.weapon).affixMap)).map(num)
      out.push({ name: we.name, kind: 'weapon', rarity: we.rarity, sourceId: we.id, level: num(obj(weapon.weapon).level), dupe: (affix[0] ?? 0) + 1 })
    }
  }
  return out
}

/** Honkai: Star Rail's showcase: eidolons are the rank, superimposition the light cone's rank. */
export function readStarRailProfile(data: Json, chars: CatalogEntry[], cones: CatalogEntry[]): ProfileUnit[] {
  const c = byId(chars)
  const w = byId(cones)
  const out: ProfileUnit[] = []
  for (const a of arr(obj(data.detailInfo).avatarDetailList).map(obj)) {
    const entry = c.get(str(a.avatarId))
    if (entry) out.push({ name: entry.name, kind: 'character', rarity: entry.rarity, sourceId: entry.id, level: num(a.level), dupe: num(a.rank) })
    const cone = obj(a.equipment)
    const ce = w.get(str(cone.tid))
    if (ce) out.push({ name: ce.name, kind: 'weapon', rarity: ce.rarity, sourceId: ce.id, level: num(cone.level), dupe: Math.max(1, num(cone.rank)) })
  }
  return out
}

/** Enka's ZZZ tables, reduced to what the profile needs: names and ranks by id. */
export interface ZzzTables { agents: Record<string, { name: string; rarity: number }>; weapons: Record<string, { name: string; rarity: number }> }

/** Enka's ranks (4 S, 3 A, 2 B) as the roster's rarities (5, 4, 3). */
const zzzRarity = (r: unknown) => num(r) + 1

export function readZzzTables(avatars: Json, weapons: Json, locs: Json): ZzzTables {
  const en = obj(locs.en)
  const named = (table: Json, key: string) => Object.fromEntries(Object.entries(table).map(([id, v]) => {
    const name = str(en[str(obj(v)[key])])
    return [id, { name, rarity: zzzRarity(obj(v).Rarity) }]
  }).filter(([, v]) => (v as { name: string }).name))
  return { agents: named(avatars, 'Name'), weapons: named(weapons, 'ItemName') }
}

/** Zenless Zone Zero's showcase: the mindscape is the talent level, the W-Engine's phase its upgrade level. */
export function readZzzProfile(data: Json, tables: ZzzTables): ProfileUnit[] {
  const out: ProfileUnit[] = []
  for (const a of arr(obj(obj(data.PlayerInfo).ShowcaseDetail).AvatarList).map(obj)) {
    const agent = tables.agents[str(a.Id)]
    if (agent) out.push({ name: agent.name, kind: 'character', rarity: agent.rarity, sourceId: str(a.Id), level: num(a.Level), dupe: num(a.TalentLevel) })
    const w = obj(a.Weapon)
    const we = tables.weapons[str(w.Id)]
    if (we) out.push({ name: we.name, kind: 'weapon', rarity: we.rarity, sourceId: str(w.Id), level: num(w.Level), dupe: Math.max(1, num(w.UpgradeLevel)) })
  }
  return out
}

async function fetchJson(url: string): Promise<Json> {
  const r = await window.ipcRenderer.invoke('gacha:fetch-json', url) as { ok: boolean; data?: unknown; error?: string }
  if (!r?.ok) throw new Error(profileError(r?.error ?? 'No answer'))
  return obj(r.data)
}

/** Enka's answers in words: no such player, a game update it's catching up with, too many requests. */
function profileError(e: string): string {
  if (/\b404\b/.test(e)) return 'No player with that UID.'
  if (/\b424\b/.test(e)) return 'The game is updating; try again in a while.'
  if (/\b429\b/.test(e)) return 'Too many requests; try again in a minute.'
  if (/\b5\d\d\b/.test(e)) return 'The profile service is down; try again later.'
  return e
}

const ZZZ_KEY = 'omnio.gachaProfile.zzz'
const ZZZ_AGE = 7 * 24 * 3600 * 1000

async function zzzTables(): Promise<ZzzTables> {
  try {
    const saved = JSON.parse(localStorage.getItem(ZZZ_KEY) ?? 'null') as { at: number; tables: ZzzTables } | null
    if (saved && Date.now() - saved.at < ZZZ_AGE) return saved.tables
  } catch { /* fetched again */ }
  const [avatars, weapons, locs] = await Promise.all(['avatars.json', 'weapons.json', 'locs.json'].map((f) => fetchJson(ZZZ_STORE + f)))
  const tables = readZzzTables(avatars, weapons, locs)
  try { localStorage.setItem(ZZZ_KEY, JSON.stringify({ at: Date.now(), tables })) } catch { /* not kept */ }
  return tables
}

/** The account's showcase. An empty list means nothing is on show. */
export async function fetchProfile(game: GachaGame): Promise<ProfileUnit[]> {
  const url = game.preset ? ENKA_URL[game.preset] : undefined
  const uid = game.uid?.trim()
  if (!url || !uid) return []
  if (game.preset === 'zzz') {
    const [data, tables] = await Promise.all([fetchJson(url(uid)), zzzTables()])
    return readZzzProfile(data, tables)
  }
  const [data, chars, weapons] = await Promise.all([fetchJson(url(uid)), loadCatalog(game.preset, 'character'), loadCatalog(game.preset, 'weapon')])
  return game.preset === 'genshin' ? readGenshinProfile(data, chars, weapons) : readStarRailProfile(data, chars, weapons)
}

/**
 * The roster with the profile's units: their level, and copies raised to
 * the duplicate level shown (never lowered: the log may know of more).
 * Weapons on several characters count once, at the highest level shown.
 */
export function applyProfile(game: GachaGame, shown: ProfileUnit[]): { units: GachaUnit[]; changed: string[] } {
  const best = new Map<string, ProfileUnit>()
  for (const u of shown) {
    const k = unitKey(u.name)
    const had = best.get(k)
    if (!had || u.dupe > had.dupe || (u.dupe === had.dupe && u.level > had.level)) best.set(k, u)
  }
  const roster = new Map(buildRoster(game).map((e) => [e.key, e]))
  const scale = dupeScaleOf(game)
  const units = [...(game.units ?? [])]
  const changed: string[] = []
  for (const [k, u] of best) {
    const copies = Math.max(1, u.dupe - scale[u.kind].from + 1)
    const entry = roster.get(k)
    const i = units.findIndex((x) => unitKey(x.name) === k)
    const old = i >= 0 ? units[i] : undefined
    const pulled = entry ? entry.pulled : 0
    const base = Math.max(old?.baseCopies ?? 0, copies - pulled)
    const next: GachaUnit = old
      ? { ...old, baseCopies: base, level: u.level || old.level, sourceId: old.sourceId ?? u.sourceId }
      : { id: crypto.randomUUID(), name: entry?.name ?? u.name, kind: entry?.kind ?? u.kind, rarity: entry?.rarity ?? u.rarity, baseCopies: base, level: u.level || undefined, sourceId: u.sourceId, createdAt: Date.now() }
    if (old && old.baseCopies === next.baseCopies && old.level === next.level && old.sourceId === next.sourceId) continue
    if (old) units[i] = next
    else units.push(next)
    changed.push(next.name)
  }
  return { units, changed }
}
