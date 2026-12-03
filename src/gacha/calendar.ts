// The calendar of a gacha game: its banners, events and challenges with
// their dates. Genshin Impact, Honkai: Star Rail and Zenless Zone Zero
// come from api.ennead.cc, a community calendar built from the games'
// own announcements; Arknights (Global server) and Arknights: Endfield
// from their wiki.gg wikis, Endfield's in the account's server time
// (Asia or Americas / Europe); NIKKE's events from its Fandom wiki and
// Make Drama's events and rate-up summons from mad.altterisk.cc, both in
// UTC+9. Any game can have entries added by hand.
// Banners fetched before are kept after they end, so a character's past
// banners can be counted.

import type { GachaEvent, GachaGame } from '../types/gacha'
import { fileUrls, templates } from './unitInfo'
import { fetchNikkeCalendar, NIKKE_WIKI } from './nikke'
import { fetchMadCalendar, MAD_SOURCE } from './makeDrama'

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
const ms = (seconds: unknown): number | undefined => {
  const n = Number(seconds)
  return Number.isFinite(n) && n > 0 ? n * 1000 : undefined
}

const CALENDARS: Record<string, string> = { genshin: 'genshin', hsr: 'starrail', zzz: 'zenless' }
const WIKIS: Record<string, string> = { arknights: 'arknights.wiki.gg', endfield: 'endfield.wiki.gg', nikke: NIKKE_WIKI, makedrama: MAD_SOURCE }
export const CALENDAR_SOURCE = 'api.ennead.cc'
export const calendarSource = (preset: string | undefined) => WIKIS[preset ?? ''] ?? CALENDAR_SOURCE

/** Arknights servers on their own schedule, which the wiki (it follows Global) doesn't list. */
const AK_OWN_SCHEDULE = new Set(['cn', 'bilibili', 'tw'])

/** Whether the game's calendar can be fetched, for this server when one is given. */
export const hasCalendar = (preset: string | undefined, server?: string) =>
  !!preset && (preset in CALENDARS || preset in WIKIS) && !(preset === 'arknights' && server && AK_OWN_SCHEDULE.has(server))

/** The game has a calendar, but not for this server. */
export const calendarNotForServer = (preset: string | undefined, server?: string) => hasCalendar(preset) && !hasCalendar(preset, server)

/** HoYoverse servers' clocks, in hours from UTC; the calendar gives Asia's (UTC+8). */
const HOYO_OFFSET: Record<string, number> = { america: -5, europe: 1, asia: 8, tw: 8, cn: 8, bilibili: 8 }

/**
 * A HoYoverse time moved to the server's clock. Times on the server's own
 * clock (resets at 04:00, events at 10:00, second-half banners at 12:00 or
 * 18:00, ends at hh:59) move with it; the rest, like the version update,
 * happen at once everywhere and stay.
 */
export function onServer(ms: number | undefined, server: string | undefined): number | undefined {
  const offset = HOYO_OFFSET[server ?? '']
  if (ms == null || offset == null || offset === 8) return ms
  const asia = new Date(ms + 8 * 3_600_000)
  const h = asia.getUTCHours()
  const m = asia.getUTCMinutes()
  const local = m === 59 || (m === 0 && [4, 10, 12, 18].includes(h))
  return local ? ms + (8 - offset) * 3_600_000 : ms
}

/** "2026/11/30 08:00:00" in a server's time zone (hours from UTC) as epoch ms. */
export function wikiTime(s: string | undefined, offsetHours: number): number | undefined {
  const m = /(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s ?? '')
  if (!m) return undefined
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)) - offsetHours * 3_600_000
}

const names = (s: string | undefined) => (s ?? '').split(',').map((x) => x.replace(/\[\[|\]\]/g, '').trim()).filter(Boolean)

const AK_FILES = 'https://arknights.wiki.gg/images/'
const fileKey = (s: string) => s.replace(/_/g, ' ').trim().toLowerCase()

/**
 * The Arknights wiki's banner art for an entry: files named "EN_<name>_banner.png"
 * (or "CN_…" before the Global art is up), with "Rerun" or the pool number
 * added for reruns and standard pools, as the wiki's templates do.
 */
function akArt(c: Record<string, string>, files: Map<string, string>): string | undefined {
  if (c.image?.trim() === 'none') return undefined
  const base = (c.image || c.imgtitle || c.name || '').trim()
  const type = (c.type ?? '').trim()
  const no = (c.no ?? '').trim()
  const tries = [
    type === 'standard' ? `Standard Pool ${no}` : type === 'kernel' ? `Kernel ${no}` : type === 'kernel locating' ? `Kernel Locating ${no}` : '',
    /rerun/.test(type) ? `${base} Rerun` : '',
    base,
  ].filter(Boolean)
  for (const k of tries) {
    const file = files.get(fileKey(k))
    if (file) return AK_FILES + encodeURIComponent(file.replace(/ /g, '_'))
  }
  return undefined
}

/** Banner art files on a wiki page, by name without the server prefix; the Global (EN) art wins. */
function akFiles(list: string[]): Map<string, string> {
  const out = new Map<string, string>()
  for (const f of list) {
    const m = /^(EN|CN)[_ ](.+)[_ ]banner\.png$/i.exec(f)
    if (!m) continue
    const k = fileKey(m[2])
    if (m[1].toUpperCase() === 'EN' || !out.has(k)) out.set(k, f)
  }
  return out
}

/**
 * Banners and events from the Arknights wiki: "Banners cell" entries of
 * a year's banner page and "Onup events cell" entries of the events page,
 * with Global dates (UTC-7) and the art among the pages' files.
 */
export function readArknightsWiki(banners: string, events: string, images: string[] = []): GachaEvent[] {
  const out: GachaEvent[] = []
  const files = akFiles(images)
  for (const c of templates(banners, 'Banners cell')) {
    const startAt = wikiTime(c.globalstart, -7)
    if (!startAt || !c.name) continue
    out.push({ id: `ak-banner-${c.name}-${startAt}`, title: c.name.trim(), kind: 'banner', startAt, endAt: wikiTime(c.globalend, -7), featured: names(c.operators), image: akArt(c, files) })
  }
  for (const c of templates(events, 'Onup events cell')) {
    const startAt = wikiTime(c.globalstart, -7)
    if (!startAt || !c.name) continue
    out.push({ id: `ak-event-${c.name}-${startAt}`, title: c.name.trim(), kind: 'event', startAt, endAt: wikiTime(c.globalend, -7), image: akArt(c, files) })
  }
  return out
}

/** Endfield servers in the wiki's tables: their column prefix and UTC offset. */
const EF_SERVERS: Record<string, { col: 'Asia' | 'Ameu'; offset: number }> = { asia: { col: 'Asia', offset: 8 }, ameu: { col: 'Ameu', offset: -5 } }

/**
 * Endfield's operator banners and weapon issues from the wiki's tables,
 * in the given server's times, and events from its event table (UTC).
 * `art` turns a row's image file into its address.
 */
export function readEndfieldWiki(banners: Json[], issues: Json[], events: Json[], server = 'asia', art: (file: string) => string | undefined = () => undefined): GachaEvent[] {
  const { col, offset } = EF_SERVERS[server] ?? EF_SERVERS.asia
  const out: GachaEvent[] = []
  const split = (s: unknown) => str(s).split(/[;,]/).map((x) => x.trim()).filter(Boolean)
  for (const b of banners.map((x) => obj(x.title))) {
    const startAt = wikiTime(str(b[`${col}StartTime`]), offset)
    const name = str(b.Banner).trim()
    if (!startAt || !name) continue
    const featured = split(b.RateUpOperator)
    out.push({ id: `ef-banner-${name}-${startAt}`, title: name, kind: 'banner', startAt, endAt: wikiTime(str(b[`${col}EndTime`]), offset), featured: featured.length ? featured : split(b.LimitedOperators).slice(0, 1), image: art(str(b.Image).trim()) })
  }
  for (const b of issues.map((x) => obj(x.title))) {
    const startAt = wikiTime(str(b[`${col}StartTime`]), offset)
    const name = str(b.Issue).trim()
    if (!startAt || !name || str(b.IsPermanent) === '1') continue
    out.push({ id: `ef-issue-${name}-${startAt}`, title: name, kind: 'banner', startAt, endAt: wikiTime(str(b[`${col}EndTime`]), offset), featured: split(b.RateUpWeapon), image: art(str(b.Image).trim()) })
  }
  for (const e of events.map((x) => obj(x.title))) {
    const startAt = wikiTime(str(e.AsiaStartTime), 0)
    if (!startAt || !str(e.Event)) continue
    out.push({ id: `ef-event-${str(e.Event)}-${startAt}`, title: str(e.Event), kind: /challenge/i.test(str(e.Type)) ? 'challenge' : 'event', startAt, endAt: wikiTime(str(e.AsiaEndTime), 0), image: art(str(e.Image).trim()) })
  }
  return out
}

async function fetchData(url: string): Promise<Json> {
  const r = await window.ipcRenderer.invoke('gacha:fetch-json', url) as { ok: boolean; data?: unknown; error?: string }
  if (!r?.ok) throw new Error(r?.error ?? 'No answer')
  return obj(r.data)
}

/** A wiki page's source and the files it shows. */
async function wikiPage(host: string, page: string): Promise<{ text: string; images: string[] }> {
  const q = new URLSearchParams({ action: 'parse', page, prop: 'wikitext|images', format: 'json', formatversion: '2' })
  const p = obj((await fetchData(`https://${host}/api.php?${q}`)).parse)
  return { text: str(p.wikitext), images: arr(p.images).map(str) }
}

/** Top-rarity names of a list of characters or weapons (5, or rank S). */
const tops = (list: unknown) => arr(list).map(obj).filter((x) => str(x.rarity) === '5' || str(x.rarity) === 'S').map((x) => str(x.name).trim()).filter(Boolean)

/** The calendar's answer as entries, in the server's times; exported for tests. */
export function readCalendar(preset: string, data: Json, server?: string): GachaEvent[] {
  const out: GachaEvent[] = []
  const at = (s: unknown) => onServer(ms(s), server)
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
      startAt: at(b.start_time), endAt: at(b.end_time),
      featured: [...chars, ...weapons],
    })
  })
  arr(data.events).map(obj).forEach((e, i) => {
    if (!str(e.name).trim()) return
    out.push({ id: `event-${str(e.id) || i}`, title: str(e.name).trim(), kind: 'event', startAt: at(e.start_time), endAt: at(e.end_time), image: str(e.image_url) || undefined })
  })
  arr(data.challenges).map(obj).forEach((c, i) => {
    if (!str(c.name).trim()) return
    out.push({ id: `challenge-${str(c.name)}-${str(c.start_time) || i}`, title: str(c.name).trim(), kind: 'challenge', startAt: at(c.start_time), endAt: at(c.end_time) })
  })
  return out
}

const cargoRows = async (table: string, fields: string, where: string, order: string) => {
  const q = new URLSearchParams({ action: 'cargoquery', tables: table, fields, where, order_by: order, limit: '200', format: 'json' })
  return arr((await fetchData(`https://${WIKIS.endfield}/api.php?${q}`)).cargoquery).map(obj)
}

/** The game's calendar; `server` picks the times where the source has one per server (Endfield). */
export async function fetchCalendar(preset: string, server?: string): Promise<GachaEvent[]> {
  const year = new Date().getFullYear()
  if (!hasCalendar(preset, server)) throw new Error('This server has no calendar source')
  if (preset === 'arknights') {
    const [banners, events] = await Promise.all([wikiPage(WIKIS.arknights, `Headhunting/Banners/${year}`), wikiPage(WIKIS.arknights, 'Event')])
    return readArknightsWiki(banners.text, events.text, [...banners.images, ...events.images])
  }
  if (preset === 'nikke') return fetchNikkeCalendar()
  if (preset === 'makedrama') return fetchMadCalendar()
  if (preset === 'endfield') {
    const since = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10)
    const times = 'AsiaStartTime,AsiaEndTime,AmeuStartTime,AmeuEndTime'
    const [banners, issues, events] = await Promise.all([
      cargoRows('Banners', `Banner,Image,RateUpOperator,LimitedOperators,${times}`, `AsiaEndTime > "${since}"`, 'AsiaStartTime'),
      cargoRows('Issues', `Issue,Image,RateUpWeapon,IsPermanent,${times}`, `AsiaEndTime > "${since}"`, 'AsiaStartTime'),
      cargoRows('Events', 'Event,Type,Image,AsiaStartTime,AsiaEndTime', `AsiaEndTime > "${since}"`, 'AsiaStartTime'),
    ])
    // Only files that exist on the wiki get an address.
    const files = [...banners, ...issues, ...events].map((r) => str(obj(r.title).Image).trim()).filter(Boolean)
    const urls = await fileUrls(WIKIS.endfield, files)
    const art = (f: string) => (f ? urls.get(f) ?? urls.get(f.charAt(0).toUpperCase() + f.slice(1).replace(/_/g, ' ')) : undefined)
    return readEndfieldWiki(banners, issues, events, server, art)
  }
  const game = CALENDARS[preset]
  if (!game) throw new Error('This game has no calendar source')
  return readCalendar(preset, await fetchData(`https://${CALENDAR_SOURCE}/mihoyo/${game}/calendar`), server)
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
