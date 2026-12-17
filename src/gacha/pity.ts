import type { GachaBanner, GachaGame, GachaPull } from '../types/gacha'

export interface TopPull {
  pull: GachaPull
  at: number
}

export interface PityState {
  pity: number
  minorPity: number
  guaranteed: boolean
  total: number
  tops: TopPull[]
  minors: number
  sinceStart: number
}

export function bannerPulls(game: GachaGame, bannerId: string): GachaPull[] {
  return game.pulls.filter((p) => p.bannerId === bannerId).sort((a, b) => a.createdAt - b.createdAt)
}

export function pityOf(game: GachaGame, banner: GachaBanner): PityState {
  const s: PityState = { pity: 0, minorPity: 0, guaranteed: false, total: 0, tops: [], minors: 0, sinceStart: 0 }
  for (const p of bannerPulls(game, banner.id)) {
    if (p.bannerStart) {
      s.sinceStart = 0
      if (banner.pityCarries === false) {
        s.pity = 0
        s.minorPity = 0
        s.guaranteed = false
      }
      continue
    }
    if (p.baseline) {
      s.pity = p.count
      s.minorPity = 0
      s.guaranteed = !!p.guaranteed
      continue
    }
    s.total += p.count
    s.sinceStart += p.count
    if (p.rarity >= banner.topRarity) {
      s.pity += 1
      s.tops.push({ pull: p, at: s.pity })
      s.pity = 0
      s.minorPity = 0
      s.guaranteed = banner.guarantee && !!p.lostFiftyFifty
    } else if (p.rarity === banner.topRarity - 1) {
      s.pity += 1
      s.minorPity = 0
      s.minors += 1
    } else {
      s.pity += p.count
      s.minorPity += p.count
    }
  }
  return s
}

export const sparkLeft = (banner: GachaBanner, state: PityState) => (banner.spark ? Math.max(0, banner.spark - state.sinceStart) : undefined)

export const pullsLeft = (banner: GachaBanner, state: PityState) => (banner.hardPity > 0 ? Math.max(0, banner.hardPity - state.pity) : undefined)

export function averagePity(state: PityState): number | undefined {
  if (state.tops.length === 0) return undefined
  return Math.round(state.tops.reduce((n, x) => n + x.at, 0) / state.tops.length)
}
