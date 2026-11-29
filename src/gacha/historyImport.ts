// Turns the pull history a game hands out (handlers/gacha.rs) into log
// entries: each banner type goes to its banner, 4★ and 5★ pulls are kept
// one by one with their name, and the 3★ pulls between them become plain
// pull counts. A top pull from the standard pool on a limited banner is a
// lost 50/50. Later imports only add what came after the last one.

import type { GachaBanner, GachaGame, GachaPull } from '../types/gacha'
import { GACHA_PRESETS } from './presets'

export interface HistoryRecord {
  id: string
  type: string
  name: string
  item: string
  rank: number
  /** "YYYY-MM-DD HH:MM:SS", the server's local time. */
  time: string
}

interface Source {
  /** Banner types to read, and the preset banner each one goes to. */
  types: { type: string; banner: string }[]
  /** Top-rarity names of the standard pool: getting one on a limited banner loses the 50/50. */
  standard: string[]
}

export const HISTORY_SOURCES: Record<string, Source> = {
  genshin: {
    types: [
      { type: '301', banner: 'Character event' },
      { type: '302', banner: 'Weapon event' },
      { type: '500', banner: 'Chronicled wish' },
      { type: '200', banner: 'Standard' },
    ],
    standard: [
      'Diluc', 'Jean', 'Keqing', 'Mona', 'Qiqi', 'Tighnari', 'Dehya', 'Yumemizuki Mizuki',
      "Amos' Bow", 'Aquila Favonia', 'Lost Prayer to the Sacred Winds', 'Primordial Jade Winged-Spear',
      'Skyward Atlas', 'Skyward Blade', 'Skyward Harp', 'Skyward Pride', 'Skyward Spine', "Wolf's Gravestone",
    ],
  },
  hsr: {
    types: [
      { type: '11', banner: 'Character event' },
      { type: '12', banner: 'Light cone event' },
      { type: '1', banner: 'Standard' },
    ],
    standard: [
      'Bailu', 'Bronya', 'Clara', 'Gepard', 'Himeko', 'Welt', 'Yanqing',
      "But the Battle Isn't Over", 'In the Name of the World', 'Moment of Victory', 'Night on the Milky Way',
      'Sleep Like the Dead', 'Something Irreplaceable', 'Time Waits for No One',
    ],
  },
}

/** Numeric ids as strings, compared without losing precision. */
export const idGreater = (a: string, b: string) => a.length > b.length || (a.length === b.length && a > b)

/** The banner each history type goes to: one already linked, one with the preset's name, or a new one. */
export function bannersFor(game: GachaGame, source: Source): { banners: GachaBanner[]; byType: Map<string, GachaBanner> } {
  const banners = [...game.banners]
  const byType = new Map<string, GachaBanner>()
  const preset = GACHA_PRESETS.find((p) => p.id === game.preset)
  for (const { type, banner: name } of source.types) {
    let i = banners.findIndex((b) => b.sourceType === type)
    if (i < 0) i = banners.findIndex((b) => !b.sourceType && b.name === name)
    if (i < 0) {
      const spec = preset?.banners.find((b) => b.name === name) ?? { name, hardPity: 90, topRarity: 5, guarantee: false, minorPity: 10 }
      banners.push({ ...spec, id: crypto.randomUUID() })
      i = banners.length - 1
    }
    banners[i] = { ...banners[i], sourceType: type }
    byType.set(type, banners[i])
  }
  return { banners, byType }
}

/** The last imported id per history type, to fetch only what's new. */
export function importedSince(game: GachaGame): Record<string, string> {
  const out: Record<string, string> = {}
  for (const b of game.banners) if (b.sourceType && b.lastImportedId) out[b.sourceType] = b.lastImportedId
  return out
}

/** Banners that get history for the first time while holding entries logged by hand. */
export function manualOnFirstImport(game: GachaGame, source: Source): number {
  const { byType } = bannersFor(game, source)
  let n = 0
  for (const b of byType.values()) {
    if (b.lastImportedId) continue
    n += game.pulls.filter((p) => p.bannerId === b.id && !p.imported).length
  }
  return n
}

export interface ImportSummary { pulls: number; tops: number; minors: number }

const timeOf = (t: string) => {
  const ms = Date.parse(t.replace(' ', 'T'))
  return Number.isFinite(ms) ? ms : Date.now()
}

/**
 * The game with the records added. `replaceManual` drops what was logged
 * by hand on banners importing for the first time, so nothing counts twice.
 */
export function applyHistory(game: GachaGame, records: HistoryRecord[], replaceManual: boolean): { patch: Partial<GachaGame>; summary: ImportSummary } {
  const source = HISTORY_SOURCES[game.preset ?? '']
  const summary: ImportSummary = { pulls: 0, tops: 0, minors: 0 }
  if (!source) return { patch: {}, summary }
  const { banners, byType } = bannersFor(game, source)
  const standard = new Set(source.standard.map((s) => s.toLowerCase()))
  let pulls = [...game.pulls]
  const updated = new Map<string, GachaBanner>()

  for (const [type, banner] of byType) {
    const recs = records.filter((r) => r.type === type && (!banner.lastImportedId || idGreater(r.id, banner.lastImportedId)))
      .sort((a, b) => (idGreater(a.id, b.id) ? 1 : idGreater(b.id, a.id) ? -1 : 0))
    if (recs.length === 0) continue
    if (!banner.lastImportedId && replaceManual) pulls = pulls.filter((p) => p.bannerId !== banner.id || p.imported)

    const limited = banner.guarantee
    let plain: GachaPull | null = null
    let seq = 0
    let lastSecond = ''
    for (const r of recs) {
      seq = r.time === lastSecond ? seq + 1 : 0
      lastSecond = r.time
      const createdAt = timeOf(r.time) + seq
      const date = r.time.slice(0, 10)
      summary.pulls++
      if (r.rank >= banner.topRarity - 1) {
        plain = null
        const top = r.rank >= banner.topRarity
        if (top) summary.tops++
        else summary.minors++
        pulls.push({
          id: crypto.randomUUID(), bannerId: banner.id, date, count: 1, rarity: r.rank, name: r.name,
          lostFiftyFifty: top && limited ? standard.has(r.name.toLowerCase()) : undefined,
          imported: true, createdAt,
        })
      } else if (plain && plain.date === date) {
        plain.count++
      } else {
        plain = { id: crypto.randomUUID(), bannerId: banner.id, date, count: 1, rarity: 0, imported: true, createdAt }
        pulls.push(plain)
      }
    }
    updated.set(banner.id, { ...banner, lastImportedId: recs[recs.length - 1].id })
  }

  return {
    patch: { banners: banners.map((b) => updated.get(b.id) ?? b), pulls },
    summary,
  }
}
