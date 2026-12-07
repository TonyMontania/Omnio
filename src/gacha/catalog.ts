// Every character and weapon a game has, from the same sources as the
// character pages, to pick from when typing a name. Some games have more
// than one unit under one name (Arknights' three Amiyas, the Traveler of
// each element, the Trailblazer of each Path); those get the part that
// tells them apart in brackets, and keep the source's own id so their
// page loads the right one.

import type { GachaUnitKind } from '../types/gacha'
import { loadMadCatalog } from './makeDrama'
import { loadNikkeCatalog } from './nikke'

export interface CatalogEntry {
  /** The source's id (yatta, encore, game data) or the wiki page title. */
  id: string
  /** Unique within the game: "Amiya (Guard)", "Traveler (Anemo)". */
  name: string
  kind: GachaUnitKind
  rarity: number
}

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')

async function fetchJson(url: string): Promise<Json> {
  const r = await window.ipcRenderer.invoke('gacha:fetch-json', url) as { ok: boolean; data?: unknown; error?: string }
  if (!r?.ok) throw new Error(r?.error ?? 'No answer')
  return obj(r.data)
}

const items = (data: Json) => Object.values(obj(obj(data.data).items)).map(obj)

/**
 * Names that more than one entry share get `detail` in brackets; entries
 * that end up with the same name (the Traveler's two twins) are one.
 */
export function tellApart(list: (CatalogEntry & { detail?: string })[]): CatalogEntry[] {
  const count = new Map<string, number>()
  for (const e of list) count.set(e.name.toLowerCase(), (count.get(e.name.toLowerCase()) ?? 0) + 1)
  const seen = new Set<string>()
  const out: CatalogEntry[] = []
  for (const { detail, ...e } of list) {
    const name = (count.get(e.name.toLowerCase()) ?? 0) > 1 && detail ? `${e.name} (${detail})` : e.name
    if (seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    out.push({ ...e, name })
  }
  return out
}

const GI_ELEMENT: Record<string, string> = { Fire: 'Pyro', Water: 'Hydro', Wind: 'Anemo', Electric: 'Electro', Grass: 'Dendro', Ice: 'Cryo', Rock: 'Geo' }
const SR_PATH: Record<string, string> = { Warrior: 'Destruction', Rogue: 'The Hunt', Mage: 'Erudition', Shaman: 'Harmony', Warlock: 'Nihility', Knight: 'Preservation', Priest: 'Abundance', Memory: 'Remembrance', Elation: 'Elation' }
const AK_CLASS: Record<string, string> = { PIONEER: 'Vanguard', WARRIOR: 'Guard', TANK: 'Defender', SNIPER: 'Sniper', CASTER: 'Caster', MEDIC: 'Medic', SUPPORT: 'Supporter', SPECIAL: 'Specialist' }

async function wikiCategory(host: string, category: string): Promise<string[]> {
  const q = new URLSearchParams({ action: 'query', list: 'categorymembers', cmtitle: `Category:${category}`, cmlimit: '500', cmnamespace: '0', format: 'json' })
  const d = await fetchJson(`https://${host}/api.php?${q}`)
  return arr(obj(d.query).categorymembers).map((m) => str(obj(m).title)).filter(Boolean)
}

async function cargo(table: string, fields: string): Promise<Json[]> {
  const q = new URLSearchParams({ action: 'cargoquery', tables: table, fields, limit: '500', format: 'json' })
  const d = await fetchJson(`https://endfield.wiki.gg/api.php?${q}`)
  return arr(d.cargoquery).map((r) => obj(obj(r).title))
}

const ZZZ = 'zenless-zone-zero.fandom.com'
const ZZZ_RANK: [string, number][] = [['S', 5], ['A', 4], ['B', 3]]

async function fromWikiRanks(kind: GachaUnitKind, categories: (rank: string) => string[]): Promise<CatalogEntry[]> {
  const out: CatalogEntry[] = []
  for (const [rank, rarity] of ZZZ_RANK) {
    for (const cat of categories(rank)) {
      const names = await wikiCategory(ZZZ, cat).catch(() => [])
      out.push(...names.map((name) => ({ id: name, name, kind, rarity })))
    }
  }
  return tellApart(out)
}

type Loader = () => Promise<CatalogEntry[]>

const LOADERS: Record<string, Partial<Record<GachaUnitKind, Loader>>> = {
  genshin: {
    character: async () => tellApart(items(await fetchJson('https://gi.yatta.moe/api/v2/en/avatar'))
      .map((c) => ({ id: str(c.id), name: str(c.name), kind: 'character' as const, rarity: Number(c.rank) || 5, detail: GI_ELEMENT[str(c.element)] ?? str(c.element) }))),
    weapon: async () => tellApart(items(await fetchJson('https://gi.yatta.moe/api/v2/en/weapon'))
      .map((c) => ({ id: str(c.id), name: str(c.name), kind: 'weapon' as const, rarity: Number(c.rank) || 3 }))),
  },
  hsr: {
    character: async () => tellApart(items(await fetchJson('https://sr.yatta.moe/api/v2/en/avatar'))
      .map((c) => ({ id: str(c.id), name: str(c.name), kind: 'character' as const, rarity: Number(c.rank) || 4, detail: SR_PATH[str(obj(c.types).pathType)] }))),
    weapon: async () => tellApart(items(await fetchJson('https://sr.yatta.moe/api/v2/en/equipment'))
      .map((c) => ({ id: str(c.id), name: str(c.name), kind: 'weapon' as const, rarity: Number(c.rank) || 3 }))),
  },
  wuwa: {
    character: async () => tellApart(arr((await fetchJson('https://api.encore.moe/en/character')).roleList).map(obj)
      .map((c) => ({ id: str(c.Id), name: str(c.Name), kind: 'character' as const, rarity: Number(c.QualityId) || 4 }))),
    weapon: async () => tellApart(arr((await fetchJson('https://api.encore.moe/en/weapon')).weapons).map(obj)
      .map((c) => ({ id: str(c.Id), name: str(c.Name), kind: 'weapon' as const, rarity: Number(c.QualityId) || 3 }))),
  },
  zzz: {
    character: () => fromWikiRanks('character', (r) => [`${r}-Rank Agents`]),
    weapon: () => fromWikiRanks('weapon', (r) => [`${r}-Rank W-Engines`]),
    bangboo: () => fromWikiRanks('bangboo', (r) => [`${r}-Rank Assigned Bangboo`, `${r}-Rank Combat Bangboo`]),
  },
  arknights: {
    character: async () => {
      const r = await window.ipcRenderer.invoke('arknights:operators') as { ok: boolean; data?: unknown; error?: string }
      if (!r?.ok) throw new Error(r?.error ?? 'No answer')
      return tellApart(arr(r.data).map(obj).map((c) => ({
        id: str(c.id), name: str(c.name), kind: 'character' as const, rarity: Number(c.rarity) || 1, detail: AK_CLASS[str(c.profession)] ?? str(c.profession),
      })))
    },
  },
  nikke: { character: loadNikkeCatalog },
  makedrama: { character: loadMadCatalog },
  endfield: {
    character: async () => tellApart((await cargo('Operators', 'Operator,Id,Rarity'))
      .map((c) => ({ id: str(c.Operator), name: str(c.Operator), kind: 'character' as const, rarity: Number(c.Rarity) || 4 }))),
    weapon: async () => tellApart((await cargo('Weapons', 'Weapon,Id,Rarity'))
      .map((c) => ({ id: str(c.Weapon), name: str(c.Weapon), kind: 'weapon' as const, rarity: Number(c.Rarity) || 3 }))),
  },
}

export const hasCatalog = (preset: string | undefined, kind: GachaUnitKind) => !!preset && !!LOADERS[preset]?.[kind]

// One load per game and kind a session; kept a week so typing works offline.
const loaded = new Map<string, Promise<CatalogEntry[]>>()
const STORE = 'omnio.gachaCatalog.v2.'
const MAX_AGE = 7 * 24 * 3600 * 1000

/** Names without the markup some sources keep in them ("LV.<unbreak>999</unbreak>"). */
const plainNames = (list: CatalogEntry[]) => list.map((e) => (/[<>]/.test(e.name) ? { ...e, name: e.name.replace(/<[^>]*>/g, '').trim() } : e))

export function loadCatalog(preset: string | undefined, kind: GachaUnitKind): Promise<CatalogEntry[]> {
  const load = preset ? LOADERS[preset]?.[kind] : undefined
  if (!preset || !load) return Promise.resolve([])
  const key = `${preset}.${kind}`
  let p = loaded.get(key)
  if (p) return p
  let stale: CatalogEntry[] | null = null
  try {
    const saved = JSON.parse(localStorage.getItem(STORE + key) ?? 'null') as { at: number; list: CatalogEntry[] } | null
    if (saved?.list?.length) {
      if (Date.now() - saved.at < MAX_AGE) { p = Promise.resolve(plainNames(saved.list)); loaded.set(key, p); return p }
      stale = plainNames(saved.list)
    }
  } catch { /* fetched again */ }
  p = load().then((list) => {
    const clean = plainNames(list).filter((e) => e.name && e.id)
    try { localStorage.setItem(STORE + key, JSON.stringify({ at: Date.now(), list: clean })) } catch { /* not kept */ }
    return clean
  }).catch((e: unknown) => {
    loaded.delete(key)
    if (stale) return stale
    throw e
  })
  loaded.set(key, p)
  return p
}

/** The entry a typed name stands for, if the catalog has it. */
export const findInCatalog = (list: CatalogEntry[], name: string) => {
  const n = name.trim().toLowerCase()
  return n ? list.find((e) => e.name.toLowerCase() === n) : undefined
}
