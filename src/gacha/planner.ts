import type { GachaBanner, GachaGame, GachaPlan } from '../types/gacha'
import type { PityState } from './pity'
import { pullsLeft, sparkLeft } from './pity'

export interface PullCurrency {
  cost: number
  currency: string
  tickets: string
}

export const PULL_CURRENCY: Record<string, PullCurrency> = {
  genshin: { cost: 160, currency: 'Primogems', tickets: 'Fates' },
  hsr: { cost: 160, currency: 'Stellar Jade', tickets: 'Passes' },
  zzz: { cost: 160, currency: 'Polychromes', tickets: 'Master Tapes' },
  wuwa: { cost: 160, currency: 'Astrite', tickets: 'Tides' },
  arknights: { cost: 600, currency: 'Orundum', tickets: 'Headhunting Permits' },
  endfield: { cost: 500, currency: 'Oroberyl', tickets: 'Headhunting Permits' },
  nikke: { cost: 300, currency: 'Gems', tickets: 'Advanced Recruit Vouchers' },
  makedrama: { cost: 120, currency: 'Gems', tickets: 'Summon Tickets' },
}

const GENERIC: PullCurrency = { cost: 160, currency: 'Currency', tickets: 'Tickets' }
export const currencyOf = (game: GachaGame): PullCurrency => PULL_CURRENCY[game.preset ?? ''] ?? GENERIC

export const emptyPlan = (game: GachaGame): GachaPlan => ({ currency: 0, tickets: 0, perPull: currencyOf(game).cost, daily: 0 })

export function daysUntil(date: string | undefined, now = new Date()): number {
  if (!date) return 0
  const end = new Date(date + 'T00:00')
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000))
}

export interface Available {
  now: number
  later: number
  days: number
}

export function availablePulls(plan: GachaPlan, now = new Date()): Available {
  const per = plan.perPull > 0 ? plan.perPull : 1
  const days = daysUntil(plan.until, now)
  const pulls = (currency: number) => Math.floor(Math.max(0, currency) / per) + Math.max(0, Math.floor(plan.tickets))
  return { now: pulls(plan.currency), later: pulls(plan.currency + Math.max(0, plan.daily) * days), days }
}

export interface BannerNeed {
  toTop: number | null
  toFeatured: number | null
}

export function bannerNeed(banner: GachaBanner, state: PityState): BannerNeed {
  const toTop = pullsLeft(banner, state) ?? null
  let toFeatured: number | null = banner.guarantee && toTop != null ? (state.guaranteed ? toTop : toTop + banner.hardPity) : null
  const spark = sparkLeft(banner, state)
  if (spark != null) toFeatured = toFeatured == null ? spark : Math.min(toFeatured, spark)
  if (banner.focus && toTop != null) {
    const focus = state.sinceStart >= banner.focus ? toTop : banner.focus - state.sinceStart + banner.hardPity
    toFeatured = toFeatured == null ? focus : Math.min(toFeatured, focus)
  }
  return { toTop, toFeatured }
}
