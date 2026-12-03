// The calendar of a gacha game: its banners, events and challenges with
// their dates. Genshin Impact, Honkai: Star Rail and Zenless Zone Zero
// come from api.ennead.cc, a community calendar built from the games'
// own announcements; Arknights (Global server) and Arknights: Endfield
// from their wiki.gg wikis. Any game can have entries added by hand.
// Banners fetched before are kept after they end, so a character's past
// banners can be counted.

import type { GachaEvent, GachaGame } from '../types/gacha'
import { templates } from './unitInfo'

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
const ms = (seconds: unknown): number | undefined => {
  const n = Number(seconds)
  return Number.isFinite(n) && n > 0 ? n * 1000 : undefined
}

const CALENDARS: Record<string, string> = { genshin: 'genshin', hsr: 'starrail', zzz: 'zenless' }
const WIKIS: Record<string, string> = { arknights: 'arknights.wiki.gg', endfield: 'endfield.wiki.gg' }
export const CALENDAR_SOURCE = 'api.ennead.cc'
export const calendarSource = (preset: string | undefined) => WIKIS[preset ?? ''] ?? CALENDAR_SOURCE

/** Whether the game's calendar can be fetched. */
export const hasCalendar = (preset: string | undefined) => !!preset && (preset in CALENDARS || preset in WIKIS)

/** "2026/11/30 08:00:00" in a server's time zone (hours from UTC) as epoch ms. */
export function wikiTime(s: string | undefined, offsetHours: number): number | undefined {
  const m = /(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s ?? '')
  if (!m) return undefined
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)) - offsetHours * 3_600_000
}

const names = (s: string | undefined) => (s ?? '').split(',').map((x) => x.replace(/\[\[|\]\]/g, '').trim()).filter(Boolean)

/**
 * Banners and events from the Arknights wiki: "Banners cell" entries of
 * a year's banner page and "Onup events cell" entries of the events page,
 * with Global dates (UTC-7).
 */
export function readArknightsWiki(banners: string, events: string): GachaEvent[] {
  const out: GachaEvent[] = []
  for (const c of templates(banners, 'Banners cell')) {
    const startAt = wikiTime(c.globalstart, -7)
    if (!startAt || !c.name) continue
    out.push({ id: `ak-banner-${c.name}-${startAt}`, title: c.name.trim(), kind: 'banner', startAt, endAt: wikiTime(c.globalend, -7), featured: names(c.operators) })
  }
  for (const c of templates(events, 'Onup events cell')) {
    const startAt = wikiTime(c.globalstart, -7)
    if (!startAt || !c.name) continue
    out.push({ id: `ak-event-${c.name}-${startAt}`, title: c.name.trim(), kind: 'event', startAt, endAt: wikiTime(c.globalend, -7) })
  }
  return out
}

/** Endfield banners from a year's banner page (UTC+8) and events from the wiki's event table (UTC). */
export function readEndfieldWiki(banners: string, events: Json[]): GachaEvent[] {
  const out: GachaEvent[] = []
  for (const c of templates(banners, 'Banners cell')) {
    const startAt = wikiTime(c.start, 8)
    if (!startAt || !c.name) continue
    const featured = names(c.rateup)
    out.push({ id: `ef-banner-${c.name}-${startAt}`, title: c.name.trim(), kind: 'banner', startAt, endAt: wikiTime(c.end, 8), featured: featured.length ? featured : names(c.operators).slice(0, 1) })
  }
  for (const e of events.map((x) => obj(x.title))) {
    const startAt = wikiTime(str(e.AsiaStartTime), 0)
    if (!startAt || !str(e.Event)) continue
    out.push({ id: `ef-event-${str(e.Event)}-${startAt}`, title: str(e.Event), kind: /challenge/i.test(str(e.Type)) ? 'challenge' : 'event', startAt, endAt: wikiTime(str(e.AsiaEndTime), 0) })
  }
  return out
}

async function fetchData(url: string): Promise<Json> {
  const r = await window.ipcRenderer.invoke('gacha:fetch-json', url) as { ok: boolean; data?: unknown; error?: string }
  if (!r?.ok) throw new Error(r?.error ?? 'No answer')
  return obj(r.data)
}

async function wikiText(host: string, page: string): Promise<string> {
  const q = new URLSearchParams({ action: 'parse', page, prop: 'wikitext', format: 'json', formatversion: '2' })
  return str(obj((await fetchData(`https://${host}/api.php?${q}`)).parse).wikitext)
}

/** Top-rarity names of a list of characters or weapons (5, or rank S). */
const tops = (list: unknown) => arr(list).map(obj).filter((x) => str(x.rarity) === '5' || str(x.rarity) === 'S').map((x) => str(x.name).trim()).filter(Boolean)

/** The calendar's answer as entries; exported for tests. */
export function readCalendar(preset: string, data: Json): GachaEvent[] {
  const out: GachaEvent[] = []
  arr(data.banners).map(obj).forEach((b, i) => {
    const chars = tops(b.characters ?? b.agents)
    const weapons = tops(b.weapons ?? b.light_cones ?? b.w_engines)
    if (chars.length === 0 && weapons.length === 0) return
    const type = str(b.banner_type)
    const isWeapon = chars.length === 0 || type.includes('WEAPON')
    const fallback = preset === 'hsr' ? (isWeapon ? 'Light cone event' : 'Character event')
      : preset === 'zzz' ? (isWeapon ? 'W-Engine channel' : 'Exclusive channel')
        : (isWeapon ? 'Weapon event' : 'Character event')
    out.push({
      id: `banner-${str(b.id) || i}-${str(b.start_time)}`,
      title: str(b.name).trim() || fallback,
      kind: 'banner',
      startAt: ms(b.start_time), endAt: ms(b.end_time),
      featured: [...chars, ...weapons],
    })
  })
  arr(data.events).map(obj).forEach((e, i) => {
    if (!str(e.name).trim()) return
    out.push({ id: `event-${str(e.id) || i}`, title: str(e.name).trim(), kind: 'event', startAt: ms(e.start_time), endAt: ms(e.end_time), image: str(e.image_url) || undefined })
  })
  arr(data.challenges).map(obj).forEach((c, i) => {
    if (!str(c.name).trim()) return
    out.push({ id: `challenge-${str(c.name)}-${str(c.start_time) || i}`, title: str(c.name).trim(), kind: 'challenge', startAt: ms(c.start_time), endAt: ms(c.end_time) })
  })
  return out
}

export async function fetchCalendar(preset: string): Promise<GachaEvent[]> {
  const year = new Date().getFullYear()
  if (preset === 'arknights') {
    const [banners, events] = await Promise.all([wikiText(WIKIS.arknights, `Headhunting/Banners/${year}`), wikiText(WIKIS.arknights, 'Event')])
    return readArknightsWiki(banners, events)
  }
  if (preset === 'endfield') {
    const since = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10)
    const q = new URLSearchParams({ action: 'cargoquery', tables: 'Events', fields: 'Event,Type,AsiaStartTime,AsiaEndTime', where: `AsiaEndTime > "${since}"`, order_by: 'AsiaStartTime', limit: '100', format: 'json' })
    const [banners, events] = await Promise.all([wikiText(WIKIS.endfield, `Headhunting/Banners/${year}`), fetchData(`https://${WIKIS.endfield}/api.php?${q}`)])
    return readEndfieldWiki(banners, arr(events.cargoquery).map(obj))
  }
  const game = CALENDARS[preset]
  if (!game) throw new Error('This game has no calendar source')
  return readCalendar(preset, await fetchData(`https://${CALENDAR_SOURCE}/mihoyo/${game}/calendar`))
}

const KEEP_ENDED = 2 * 365 * 86_400_000

/**
 * The fetched entries, plus the ones added by hand and the banners fetched
 * before that have since left the source (kept two years, for the count
 * of a character's banners). Earlier events and challenges that left go.
 */
export function mergeCalendar(game: GachaGame, fetched: GachaEvent[], now = Date.now()): GachaEvent[] {
  const ids = new Set(fetched.map((e) => e.id))
  const kept = (game.events ?? []).filter((e) => e.manual
    || (e.kind === 'banner' && !ids.has(e.id) && (e.endAt ?? now) > now - KEEP_ENDED))
  return [...kept, ...fetched]
}

/** Banners on the calendar that feature this name, newest first. */
export function bannersOf(events: GachaEvent[] | undefined, name: string): GachaEvent[] {
  const key = name.trim().toLowerCase()
  return (events ?? [])
    .filter((e) => e.kind === 'banner' && e.featured?.some((f) => f.toLowerCase() === key))
    .sort((a, b) => (b.startAt ?? 0) - (a.startAt ?? 0))
}

export interface Birthday { name: string; key: string; date: string; inDays: number }

/** Birthdays (MM-DD) coming up within `days`, soonest first; 0 is today. */
export function upcomingBirthdays(list: { name: string; key: string; birthday?: string }[], days: number, now = new Date()): Birthday[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const out: Birthday[] = []
  for (const e of list) {
    if (!e.birthday) continue
    const [m, d] = e.birthday.split('-').map(Number)
    let next = new Date(today.getFullYear(), m - 1, d)
    if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d)
    const inDays = Math.round((next.getTime() - today.getTime()) / 86_400_000)
    if (inDays <= days) out.push({ name: e.name, key: e.key, date: e.birthday, inDays })
  }
  return out.sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name))
}

export type EventPhase = 'now' | 'soon' | 'ended'

export function phaseOf(e: GachaEvent, now = Date.now()): EventPhase {
  if (e.endAt != null && e.endAt < now) return 'ended'
  if (e.startAt != null && e.startAt > now) return 'soon'
  return 'now'
}

/** Whole days between now and a moment, rounded up (an event ending tonight is 1). */
export const daysTo = (at: number, now = Date.now()) => Math.max(0, Math.ceil((at - now) / 86_400_000))

/** Running ones first (ending soonest), then upcoming (starting soonest). */
export function sortEvents(list: GachaEvent[], now = Date.now()): GachaEvent[] {
  const rank: Record<EventPhase, number> = { now: 0, soon: 1, ended: 2 }
  const key = (e: GachaEvent) => {
    const p = phaseOf(e, now)
    return p === 'now' ? e.endAt ?? Infinity : p === 'soon' ? e.startAt ?? Infinity : -(e.endAt ?? 0)
  }
  return [...list].sort((a, b) => rank[phaseOf(a, now)] - rank[phaseOf(b, now)] || key(a) - key(b) || a.title.localeCompare(b.title))
}
