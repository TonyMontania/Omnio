// Turns the pull history a game hands out (handlers/gacha.rs) into log
// entries: each banner type goes to its banner, 4★ and 5★ pulls are kept
// one by one with their name, and the 3★ pulls between them become plain
// pull counts. A top pull from the standard pool on a limited banner is a
// lost 50/50. Later imports only add what came after the last one.

import type { GachaBanner, GachaGame, GachaPull, GachaUnitKind } from '../types/gacha'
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
  /**
   * Banner types to read, and the preset banner each one goes to. `also`:
   * more of the game's types that share that banner's pity (reruns).
   * `spec`: the rules of a banner the preset doesn't have.
   */
  types: { type: string; banner: string; also?: string[]; spec?: Omit<GachaBanner, 'id' | 'name'> }[]
  /** Top-rarity names of the standard pool: getting one on a limited banner loses the 50/50. */
  standard: string[]
  /** Added to the game's rank numbers so its top rarity reads as 5 (Zenless Zone Zero ranks S as 4). */
  rankOffset?: number
}

const fiveStar = (hardPity: number, softPity: number | undefined, gives: GachaUnitKind) =>
  ({ hardPity, softPity, topRarity: 5, guarantee: false, minorPity: 10, gives })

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
  zzz: {
    // Rescreenings share the pity of the channel they rerun.
    types: [
      { type: '2', banner: 'Exclusive channel', also: ['102'] },
      { type: '3', banner: 'W-Engine channel', also: ['103'] },
      { type: '1', banner: 'Standard' },
      { type: '5', banner: 'Bangboo channel', spec: fiveStar(80, undefined, 'bangboo') },
    ],
    rankOffset: 1,
    standard: [
      'Grace', 'Koleda', 'Lycaon', 'Nekomata', 'Rina', 'Soldier 11',
      'Fusion Compiler', 'Hellfire Gears', 'Steel Cushion', 'The Brimstone', 'The Restrained', 'Weeping Cradle',
    ],
  },
  wuwa: {
    types: [
      { type: '1', banner: 'Featured resonator', also: ['8', '12'] },
      { type: '2', banner: 'Featured weapon', also: ['9', '13'] },
      { type: '3', banner: 'Standard' },
      { type: '4', banner: 'Standard weapon', spec: fiveStar(80, 66, 'weapon') },
      { type: '5', banner: 'Beginner convene', spec: fiveStar(50, undefined, 'character') },
      { type: '6', banner: "Beginner's choice convene", also: ['7'], spec: fiveStar(80, 66, 'character') },
    ],
    standard: [
      'Calcharo', 'Encore', 'Jianxin', 'Lingyang', 'Verina',
      'Abyss Surges', 'Cosmic Ripples', 'Emerald of Genesis', 'Lustrous Razor', 'Static Mist',
    ],
  },
}

/** Every type of the game's to ask for, reruns included. */
export const sourceTypes = (source: Source): string[] => source.types.flatMap((x) => [x.type, ...(x.also ?? [])])

/** Numeric ids as strings, compared without losing precision. */
export const idGreater = (a: string, b: string) => a.length > b.length || (a.length === b.length && a > b)

/**
 * The banner each history type goes to: one already linked, one with the
 * preset's name, or a new one, made only for types in `withRecords` when
 * given, so banners the player never pulled on don't appear.
 */
export function bannersFor(game: GachaGame, source: Source, withRecords?: Set<string>): { banners: GachaBanner[]; byType: Map<string, GachaBanner> } {
  const banners = [...game.banners]
  const byType = new Map<string, GachaBanner>()
  const preset = GACHA_PRESETS.find((p) => p.id === game.preset)
  for (const { type, banner: name, spec: own } of source.types) {
    let i = banners.findIndex((b) => b.sourceType === type)
    if (i < 0) i = banners.findIndex((b) => !b.sourceType && b.name === name)
    if (i < 0) {
      if (withRecords && !withRecords.has(type)) continue
      const spec = preset?.banners.find((b) => b.name === name) ?? { name, ...(own ?? fiveStar(90, undefined, 'character')) }
      banners.push({ ...spec, id: crypto.randomUUID() })
      i = banners.length - 1
    }
    banners[i] = { ...banners[i], sourceType: type }
    byType.set(type, banners[i])
  }
  return { banners, byType }
}

/** The last imported id per history type (reruns share their banner's), to fetch only what's new. */
export function importedSince(game: GachaGame, source?: Source): Record<string, string> {
  const out: Record<string, string> = {}
  for (const b of game.banners) {
    if (!b.sourceType || !b.lastImportedId) continue
    out[b.sourceType] = b.lastImportedId
    for (const t of source?.types.find((x) => x.type === b.sourceType)?.also ?? []) out[t] = b.lastImportedId
  }
  return out
}

/** The main types the records belong to, reruns folded into the banner they share. */
const mainTypes = (source: Source, records: HistoryRecord[]) =>
  new Set(source.types.filter((x) => records.some((r) => r.type === x.type || x.also?.includes(r.type))).map((x) => x.type))

/** Banners that get history for the first time while holding entries logged by hand. */
export function manualOnFirstImport(game: GachaGame, source: Source, records?: HistoryRecord[]): number {
  const { byType } = bannersFor(game, source, records && mainTypes(source, records))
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
  const { banners, byType } = bannersFor(game, source, mainTypes(source, records))
  const offset = source.rankOffset ?? 0
  const standard = new Set(source.standard.map((s) => s.toLowerCase()))
  let pulls = [...game.pulls]
  const updated = new Map<string, GachaBanner>()

  for (const [type, banner] of byType) {
    const also = source.types.find((x) => x.type === type)?.also ?? []
    const recs = records.filter((r) => (r.type === type || also.includes(r.type)) && (!banner.lastImportedId || idGreater(r.id, banner.lastImportedId)))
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
      const rank = r.rank + offset
      if (rank >= banner.topRarity - 1) {
        plain = null
        const top = rank >= banner.topRarity
        if (top) summary.tops++
        else summary.minors++
        pulls.push({
          id: crypto.randomUUID(), bannerId: banner.id, date, count: 1, rarity: rank, name: r.name,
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
