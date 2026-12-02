// The calendar of a gacha game: its banners, events and challenges with
// their dates. Genshin Impact, Honkai: Star Rail and Zenless Zone Zero
// come from api.ennead.cc, a community calendar built from the games'
// own announcements; any game can have entries added by hand.

import type { GachaEvent, GachaGame } from '../types/gacha'

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
const ms = (seconds: unknown): number | undefined => {
  const n = Number(seconds)
  return Number.isFinite(n) && n > 0 ? n * 1000 : undefined
}

const CALENDARS: Record<string, string> = { genshin: 'genshin', hsr: 'starrail', zzz: 'zenless' }
export const CALENDAR_SOURCE = 'api.ennead.cc'

/** Whether the game's calendar can be fetched. */
export const hasCalendar = (preset: string | undefined) => !!preset && preset in CALENDARS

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
  const game = CALENDARS[preset]
  if (!game) throw new Error('This game has no calendar source')
  const r = await window.ipcRenderer.invoke('gacha:fetch-json', `https://${CALENDAR_SOURCE}/mihoyo/${game}/calendar`) as { ok: boolean; data?: unknown; error?: string }
  if (!r?.ok) throw new Error(r?.error ?? 'No answer')
  return readCalendar(preset, obj(r.data))
}

/** Fetched entries replace the earlier fetched ones; ones added by hand stay. */
export const mergeCalendar = (game: GachaGame, fetched: GachaEvent[]): GachaEvent[] =>
  [...(game.events ?? []).filter((e) => e.manual), ...fetched]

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
