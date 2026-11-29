// Gacha games: each game has its banner types (character, weapon,
// standard…) with their pity rules, and a log of pulls. Pity, the
// 50/50 guarantee and the history of top pulls are worked out from the
// log (gacha/pity.ts), so nothing is stored twice.

export interface GachaBanner {
  id: string
  name: string
  /** Pull that always gives the top rarity (90 in most games). */
  hardPity: number
  /** Pull where the odds start climbing, if the game has one. */
  softPity?: number
  /** Top rarity on this banner: 5, or 6 in games that go to six stars. */
  topRarity: number
  /** A top pull that isn't the featured one makes the next one featured. */
  guarantee: boolean
  /** Pulls within which the rarity below the top is assured (10). */
  minorPity?: number
}

export interface GachaPull {
  id: string
  bannerId: string
  /** YYYY-MM-DD */
  date: string
  /** Pulls this entry stands for; more than one only for plain pulls. */
  count: number
  /** 0 for plain pulls; otherwise the rarity that came out. */
  rarity: number
  name?: string
  /** A top pull that wasn't the featured character or weapon. */
  lostFiftyFifty?: boolean
  /**
   * A starting point instead of pulls: sets the pity to `count` and the
   * guarantee to `guaranteed`, for pulls made before the log began.
   */
  baseline?: boolean
  guaranteed?: boolean
  createdAt: number
}

export interface GachaGame {
  id: string
  title: string
  /** Preset the banners came from (genshin, hsr…), if any. */
  preset?: string
  color?: string
  banners: GachaBanner[]
  pulls: GachaPull[]
  createdAt: number
  updatedAt?: number
}
