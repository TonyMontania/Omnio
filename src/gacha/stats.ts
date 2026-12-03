// Numbers for the Stats tab: where top pulls landed on the pity scale,
// pulls per month and a few totals. Plain facts about the log, with no
// comparison against other players or earlier months.

import type { GachaBanner, GachaGame, GachaPull } from '../types/gacha'
import { pityOf, type TopPull } from './pity'

export interface TopOn extends TopPull { banner: GachaBanner }

/** Every top pull of the game, oldest first. */
export function topsOf(game: GachaGame): TopOn[] {
  return game.banners
    .flatMap((banner) => pityOf(game, banner).tops.map((x) => ({ ...x, banner })))
    .sort((a, b) => a.pull.createdAt - b.pull.createdAt)
}

export interface Bucket { from: number; to: number; n: number }

/** Top pulls counted in pity ranges of `size` (1–10, 11–20…) up to the highest hard pity. */
export function pityHistogram(tops: TopOn[], size = 10): Bucket[] {
  const max = Math.max(size, ...tops.map((x) => x.banner.hardPity), ...tops.map((x) => x.at))
  const buckets: Bucket[] = []
  for (let from = 1; from <= max; from += size) buckets.push({ from, to: Math.min(from + size - 1, max), n: 0 })
  for (const x of tops) {
    const b = buckets[Math.min(buckets.length - 1, Math.floor((x.at - 1) / size))]
    if (b) b.n++
  }
  return buckets
}

/** Share of top pulls that came before the banner's soft pity, on banners that have one. */
export function beforeSoft(tops: TopOn[]): { n: number; of: number } {
  const withSoft = tops.filter((x) => x.banner.softPity)
  return { n: withSoft.filter((x) => x.at < x.banner.softPity!).length, of: withSoft.length }
}

export interface Month { key: string; pulls: number }

/** Pulls in each of the last `months` months (YYYY-MM), oldest first. */
export function pullsByMonth(pulls: GachaPull[], months = 12, now = new Date()): Month[] {
  const out: Month[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, pulls: 0 })
  }
  const index = new Map(out.map((m, i) => [m.key, i]))
  for (const p of pulls) {
    if (p.baseline || p.bannerStart) continue
    const i = index.get(p.date.slice(0, 7))
    if (i !== undefined) out[i].pulls += p.count
  }
  return out
}

/**
 * 50/50s won out of those played, on banners with a guarantee. A top
 * pull right after a lost one was guaranteed, so it isn't a 50/50.
 */
export function fiftyFifty(game: GachaGame): { won: number; total: number } {
  let won = 0, total = 0
  for (const banner of game.banners) {
    if (!banner.guarantee) continue
    let guaranteed = false
    for (const x of pityOf(game, banner).tops) {
      if (!guaranteed) { total++; if (!x.pull.lostFiftyFifty) won++ }
      guaranteed = !!x.pull.lostFiftyFifty
    }
  }
  return { won, total }
}

/** Pulls logged, starting points aside. */
export const totalPulls = (game: GachaGame) => game.pulls.reduce((n, p) => n + (p.baseline || p.bannerStart ? 0 : p.count), 0)
