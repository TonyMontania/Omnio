// Make Drama: MAD, from mad.altterisk.cc, a fan database built from the
// game's files: one table with every character (rarity, attribute,
// role, faction, skills, profile) and one with the events and the
// rate-up summons, dated in UTC+9. Images are on the same site.

import type { GachaEvent, GachaInfoAttr, GachaInfoEntry, GachaUnitInfo } from '../types/gacha'
import type { CatalogEntry } from './catalog'
import { cleanText } from './unitInfo'

export const MAD_SOURCE = 'mad.altterisk.cc'
const BASE = `https://${MAD_SOURCE}`
export const madImage = (group: string, name: unknown) => (typeof name === 'string' && name ? `${BASE}/icons/${group}/${name}.webp` : undefined)

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')

async function fetchJson(url: string): Promise<Json> {
  const r = await window.ipcRenderer.invoke('gacha:fetch-json', url) as { ok: boolean; data?: unknown; error?: string }
  if (!r?.ok) throw new Error(r?.error ?? 'No answer')
  return obj(r.data)
}

// The character table is large (about 4 MB): one load a session.
let tables: Promise<Json> | null = null
export function madTables(): Promise<Json> {
  if (!tables) {
    tables = fetchJson(`${BASE}/data/characters.json`)
    tables.catch(() => { tables = null })
  }
  return tables
}

/** Playable characters (the table also has enemies and summons). */
const playable = (data: Json) => Object.values(obj(data.characters)).map(obj).filter((c) => Number(c.characterType) === 1 && str(c.nameEn))

export function readMadCatalog(data: Json): CatalogEntry[] {
  return playable(data)
    .map((c) => ({ id: str(c.code), name: str(c.nameEn).trim(), kind: 'character' as const, rarity: Number(c.defaultStar) || 1 }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export const loadMadCatalog = async () => readMadCatalog(await madTables())

/** Each named character's icon, by the name as asked; names it doesn't have are left out. */
export function readMadPortraits(data: Json, names: string[]): Record<string, string> {
  const icons = new Map(playable(data).map((c) => [str(c.nameEn).trim().toLowerCase(), madImage('char', c.iconPath)]))
  const out: Record<string, string> = {}
  for (const n of names) {
    const url = icons.get(n.trim().toLowerCase())
    if (url) out[n] = url
  }
  return out
}

export const madPortraits = async (names: string[]) => readMadPortraits(await madTables(), names)

const typeName = (data: Json, group: string, id: unknown) => str(obj(obj(obj(data.types)[group])[str(id)]).en)

/** Skill kinds: what `categorize` stands for. */
const SKILL_KIND: Record<number, string> = { 1: 'Normal Attack', 2: 'Skill', 3: 'Ultimate', 4: 'Passive' }

/** One character by code or English name, as the roster's shape. */
export function readMadCharacter(data: Json, name: string, code?: string): GachaUnitInfo {
  const list = playable(data)
  const key = name.trim().toLowerCase()
  const c = list.find((x) => (code ? str(x.code) === code : str(x.nameEn).trim().toLowerCase() === key))
  if (!c) throw new Error(`No character called "${name}"`)
  // The skills at the top star level; lower levels have weaker passives.
  const sets = obj(obj(data.skillSets)[str(c.skillSetGroup)])
  const top = Object.keys(sets).sort((a, b) => Number(b) - Number(a))[0]
  const all = obj(data.skills)
  // Normal attack, skills, ultimate, then the passive.
  const order = (s: Json) => Number(s.categorize) || 9
  const skills: GachaInfoEntry[] = arr(sets[top]).map((id) => obj(all[str(id)])).filter((s) => str(s.nameEn)).sort((a, b) => order(a) - order(b)).map((s) => {
    const texts = arr(s.descEn).map(str)
    const open = Number(s.openStar)
    return {
      kind: SKILL_KIND[Number(s.categorize)] ?? 'Skill',
      name: str(s.nameEn),
      description: [cleanText(texts[texts.length - 1] ?? ''), open > 1 ? `From ${open}★` : ''].filter(Boolean).join('\n'),
      icon: madImage('skill', s.icon),
    }
  })
  const b = arr(c.birthday).map(Number)
  const profile: [string, unknown][] = [['Hobby', c.hobbyEn], ['Specialty', c.specialtyEn], ['Likes', c.likesEn], ['Comment', c.commentEn], ['Birthday message', c.birthdayCommentEn]]
  const attrs: GachaInfoAttr[] = [
    { kind: 'element', label: 'Attribute', value: typeName(data, 'attribute', c.attributeType) },
    { kind: 'class', label: 'Role', value: typeName(data, 'role', c.roleType) },
    { kind: 'other', label: 'Position', value: typeName(data, 'position', c.positionType) },
    { kind: 'faction', label: 'Faction', value: typeName(data, 'faction', c.factionType) },
    { kind: 'other', label: 'Region', value: typeName(data, 'division', c.divisionType) },
    { kind: 'other', label: 'Voice actor', value: str(c.cvEn) },
    { kind: 'other', label: 'Illustrator', value: str(c.artistEn) },
  ]
  return {
    source: MAD_SOURCE, fetchedAt: Date.now(),
    intro: cleanText(str(c.descEn)),
    birthday: b.length >= 2 && b[0] >= 1 && b[1] >= 1 ? `${String(b[0]).padStart(2, '0')}-${String(b[1]).padStart(2, '0')}` : undefined,
    attributes: attrs.filter((a) => a.value),
    skills,
    // Duplicates turn into Memories that raise the stars; nothing to list per copy.
    dupes: [],
    lore: profile.map(([title, text]) => ({ title, text: cleanText(str(text)) })).filter((x) => x.text),
    portrait: madImage('char', c.iconPath),
  }
}

export const loadMadCharacter = async (name: string, code?: string) => readMadCharacter(await madTables(), name, code)

/** Events and rate-up summons; `names` turns character codes into names. */
export function readMadCalendar(data: Json, names: (code: string) => string | undefined = () => undefined): GachaEvent[] {
  const out: GachaEvent[] = []
  const at = (s: unknown) => { const n = Date.parse(str(s)); return Number.isFinite(n) ? n : undefined }
  const featured = (codes: unknown) => arr(codes).map((x) => names(str(x)) ?? '').filter(Boolean)
  for (const e of arr(data.events).map(obj)) {
    const title = str(obj(e.name).en).trim()
    const startAt = at(e.start)
    if (!title || !startAt) continue
    out.push({ id: `mad-event-${str(e.id)}`, title, kind: 'event', startAt, endAt: at(e.end), image: madImage('banner', e.banner) })
  }
  for (const b of arr(data.banners).map(obj)) {
    const startAt = at(b.start)
    const who = featured(b.codes)
    if (!startAt || who.length === 0) continue
    out.push({ id: `mad-banner-${arr(b.codes).map(str).join('-')}-${startAt}`, title: who.join(', '), kind: 'banner', startAt, endAt: at(b.end), featured: who })
  }
  return out
}

export async function fetchMadCalendar(): Promise<GachaEvent[]> {
  const [events, data] = await Promise.all([fetchJson(`${BASE}/data/events.json`), madTables().catch(() => ({} as Json))])
  const byCode = new Map(playable(data).map((c) => [str(c.code), str(c.nameEn).trim()]))
  return readMadCalendar(events, (code) => byCode.get(code))
}
