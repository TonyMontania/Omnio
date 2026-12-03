// Pull history files in the community formats other trackers use:
// UIGF v4 (Genshin Impact, Honkai: Star Rail and Zenless Zone Zero in one
// file), and the older UIGF v2–v3 (Genshin) and SRGF (Star Rail) files.
// Reading gives the same records the game's own history gives, so they go
// through the same import. Writing turns the log back into such a file;
// pulls logged only as counts have no names, so they go out unnamed.

import type { GachaGame } from '../types/gacha'
import type { HistoryRecord } from './historyImport'
import { HISTORY_SOURCES } from './historyImport'
import { bannerGives } from './roster'

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')

/** The UIGF v4 section of each game. */
export const UIGF_KEYS: Record<string, string> = { genshin: 'hk4e', hsr: 'hkrpg', zzz: 'nap' }
export const hasUigf = (preset: string | undefined) => !!preset && preset in UIGF_KEYS

/**
 * The banner type a record belongs to, as the game's own history names it.
 * Genshin files say which type a 400 (second character banner) folds into;
 * Zenless Zone Zero files may carry 2001-style types for channel 2.
 */
function typeOf(preset: string, r: Json): string {
  const t = str(r.uigf_gacha_type) || str(r.gacha_type)
  if (preset === 'genshin' && t === '400') return '301'
  if (preset === 'zzz' && /^\d{4}$/.test(t)) return t[0]
  return t
}

export interface UigfRead { records: HistoryRecord[]; uid: string }

/** Records for one game out of a UIGF / SRGF file, or an error to show. */
export function readUigf(preset: string, data: unknown): UigfRead | { error: string } {
  const root = obj(data)
  let lists: { uid: string; list: unknown[] }[] = []
  const key = UIGF_KEYS[preset]
  if (key && Array.isArray(root[key])) {
    lists = arr(root[key]).map(obj).map((a) => ({ uid: str(a.uid), list: arr(a.list) }))
  } else if (Array.isArray(root.list)) {
    const info = obj(root.info)
    const srgf = !!info.srgf_version
    if ((srgf && preset !== 'hsr') || (!srgf && info.uigf_version && preset !== 'genshin')) return { error: 'This file is for another game.' }
    lists = [{ uid: str(info.uid), list: arr(root.list) }]
  }
  if (lists.length === 0) return { error: 'No pulls for this game in the file.' }
  if (new Set(lists.map((l) => l.uid)).size > 1) {
    // Several accounts: the one with the most pulls.
    lists = [lists.reduce((a, b) => (b.list.length > a.list.length ? b : a))]
  }
  const records: HistoryRecord[] = lists[0].list.map(obj).map((r) => ({
    id: str(r.id), type: typeOf(preset, r), name: str(r.name), item: str(r.item_type),
    rank: Number(str(r.rank_type)) || 0, time: str(r.time),
  })).filter((r) => r.id && r.time)
  if (records.length === 0) return { error: 'No pulls for this game in the file.' }
  return { records, uid: lists[0].uid }
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0')
const stamp = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/**
 * The game's log as a UIGF v4 file. Each pull gets a record; ids are
 * numbered from the time they were logged so they keep their order.
 */
export function writeUigf(game: GachaGame, appVersion: string, now = Date.now()): Json {
  const preset = game.preset ?? ''
  const key = UIGF_KEYS[preset]
  const offset = HISTORY_SOURCES[preset]?.rankOffset ?? 0
  const banners = new Map(game.banners.map((b) => [b.id, b]))
  const list: Json[] = []
  let seq = 0
  const pulls = [...game.pulls].filter((p) => !p.baseline && !p.bannerStart).sort((a, b) => a.createdAt - b.createdAt)
  for (const p of pulls) {
    const b = banners.get(p.bannerId)
    const type = b?.sourceType ?? '1'
    const kind = bannerGives(b)
    const time = stamp(p.createdAt)
    for (let i = 0; i < Math.max(1, p.count); i++) {
      seq++
      const rank = p.rarity > 0 ? p.rarity : (b?.topRarity ?? 5) - 2
      const rec: Json = {
        gacha_type: type, item_id: '', count: '1', time,
        name: p.rarity > 0 ? p.name ?? '' : '',
        item_type: p.rarity > 0 ? (kind === 'weapon' ? (preset === 'hsr' ? 'Light Cone' : preset === 'zzz' ? 'W-Engines' : 'Weapon') : kind === 'bangboo' ? 'Bangboo' : 'Character') : (preset === 'zzz' ? 'W-Engines' : preset === 'hsr' ? 'Light Cone' : 'Weapon'),
        rank_type: String(rank - offset),
        id: `${p.createdAt}${pad(seq % 1_000_000, 6)}`,
      }
      if (preset === 'genshin') rec.uigf_gacha_type = type
      else rec.gacha_id = ''
      list.push(rec)
    }
  }
  return {
    info: { export_timestamp: Math.floor(now / 1000), export_app: 'Omnio', export_app_version: appVersion, version: 'v4.0' },
    [key]: [{ uid: game.uid ?? '0', timezone: 8, lang: 'en-us', list }],
  }
}
