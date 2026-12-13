// Gacha games: each game has its banner types (character, weapon,
// standard…) with their pity rules, and a log of pulls. Pity, the
// 50/50 guarantee and the history of top pulls are worked out from the
// log (gacha/pity.ts), so nothing is stored twice.

export interface GachaBanner {
  id: string
  name: string
  /** Pull that always gives the top rarity (90 in most games); 0 when there's none. */
  hardPity: number
  /** Pull where the odds start climbing, if the game has one. */
  softPity?: number
  /** Top rarity on this banner: 5, or 6 in games that go to six stars. */
  topRarity: number
  /** A top pull that isn't the featured one makes the next one featured. */
  guarantee: boolean
  /** Pulls within which the rarity below the top is assured (10). */
  minorPity?: number
  /** What its featured pulls are, so a new name lands in the right list. */
  gives?: GachaUnitKind
  /** The game's own number for this banner type (301, 11…), for history import. */
  sourceType?: string
  /** Newest history record imported, so the next import starts after it. */
  lastImportedId?: string
  /**
   * Pulls on one run of this banner after which the featured unit is
   * yours (Arknights' 300-pull spark, Endfield's 120). Counted from the
   * last "new banner" entry.
   */
  spark?: number
  /** False when each new run of the banner starts the pity from zero. */
  pityCarries?: boolean
  /**
   * The spark is mileage that carries between banners (NIKKE, Make
   * Drama): it counts from the last time it was spent, not per run.
   */
  mileage?: boolean
  /**
   * Pulls on one run after which the next top pull is the featured one
   * (Arknights' Focused Selection, 150).
   */
  focus?: number
}

/** Bangboo are Zenless Zone Zero's companions, with a channel of their own. */
export type GachaUnitKind = 'character' | 'weapon' | 'bangboo'

export interface DupeRange { from: number; max: number }
/** Bangboo, where a game has them, count like weapons unless set. */
export interface DupeNames { character: string; weapon: string; bangboo?: string }
export interface DupeScale { character: DupeRange; weapon: DupeRange; bangboo?: DupeRange }

/**
 * Characters raised with their own shards instead of copies (Make
 * Drama's Memories, like Blue Archive's Eleph): each starts at its
 * rarity and climbs a star at a time up to `max`.
 */
export interface StarScale {
  max: number
  /** What the game calls the shards. */
  shard: string
  /** Shards each step takes, from 1★ up: [1★→2★, 2★→3★, …]. */
  costs: number[]
}

/** Lowest and highest level of something (skills). */
export interface LevelRange { min: number; max: number }

/**
 * A character or weapon on the roster. Copies come from the pulls
 * logged with its name, plus `baseCopies` for ones got another way
 * (free, or before the log began). A unit only needs storing when it
 * has something the log doesn't say.
 */
export interface GachaUnit {
  id: string
  name: string
  kind: GachaUnitKind
  rarity: number
  baseCopies: number
  notes?: string
  /** Saved image path. */
  portrait?: string
  /** Element, class, skills, duplicate unlocks and lore, from the game's data. */
  info?: GachaUnitInfo
  /** On the wishlist: one you hope to get. */
  wanted?: boolean
  /** The game data's own id, when the name alone isn't enough (Amiya, the Traveler…). */
  sourceId?: string
  /** Character or weapon level, from the account's profile. */
  level?: number
  /** Modules you have (Arknights), by module id: the level reached, 1 to 3. */
  modules?: Record<string, number>
  /** Star level, in games that raise characters with shards; its rarity until set. */
  stars?: number
  /** Shards on hand for the next star. */
  shards?: number
  /** Each skill's level, by skill name. */
  skillLevels?: Record<string, number>
  createdAt: number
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
  /** Came from the game's history rather than logged by hand. */
  imported?: boolean
  /** Marks the start of a new run of the banner (resets the spark). */
  bannerStart?: boolean
  /** A few words kept with a top pull. */
  note?: string
  /** Saved screenshot of the pull. */
  image?: string
  createdAt: number
}

export interface GachaGame {
  id: string
  title: string
  /** Preset the banners came from (genshin, hsr…), if any. */
  preset?: string
  color?: string
  /** Saved image path: the game's icon or key art. */
  cover?: string
  /** Saved image path: an upright cover for the games grid; the icon stands in without one. */
  poster?: string
  /** Its first wiki: a Fandom subdomain, a wiki.gg host or another wiki's host. */
  wiki?: string
  /** Every wiki portraits are looked up on, in order; `wiki` is the first. */
  wikis?: string[]
  /** Where the game is installed, once found, so the next history import looks there first. */
  installDir?: string
  /**
   * One account of the game: its server and id. A game played on more
   * than one server has one record per account, each with its own log,
   * roster and plan, shown together as one game.
   */
  server?: string
  /** The account's id (UID), typed in or from an imported history. */
  uid?: string
  /** The code friends add the account with, in games where it isn't the id. */
  friendCode?: string
  /** A name for the account, to tell accounts apart. */
  account?: string
  /** The presets' revision the game's banners were last brought up to. */
  presetRev?: number
  banners: GachaBanner[]
  pulls: GachaPull[]
  units?: GachaUnit[]
  /**
   * How the game names duplicate levels: characters start at 0 (C0–C6),
   * weapons at 1 (R1–R5).
   */
  dupeNames?: DupeNames
  /** First and last duplicate level (C0–C6 is 0 to 6, Arknights' P1–P6 is 1 to 6). */
  dupeScale?: DupeScale
  /** Set when characters climb stars with shards instead of copies. */
  starScale?: StarScale
  /** Lowest and highest skill level; skills have no level without it. */
  skillRange?: LevelRange
  /** The account's level (Adventure Rank, Trailblaze Level…). */
  playerLevel?: number
  /** Highest player level; none when the game has no cap. */
  playerLevelMax?: number
  /** What the player has to pull with, for the planner. */
  plan?: GachaPlan
  /** Banners and events: from the game's calendar, plus ones added by hand. */
  events?: GachaEvent[]
  /** When the calendar was last fetched. */
  eventsFetchedAt?: number
  createdAt: number
  updatedAt?: number
}

export interface GachaPlan {
  /** Premium currency on hand (Primogems, Stellar Jade…). */
  currency: number
  /** Pull tickets on hand (Fates, Passes…). */
  tickets: number
  /** Currency one pull costs. */
  perPull: number
  /** Currency earned a day, on average. */
  daily: number
  /** YYYY-MM-DD to count the income up to. */
  until?: string
}

export interface GachaEvent {
  id: string
  title: string
  kind: 'banner' | 'event' | 'challenge'
  /** Epoch milliseconds. */
  startAt?: number
  endAt?: number
  /** Featured top-rarity names, for banners. */
  featured?: string[]
  /** The entry's art: the calendar's web address, or a saved image for entries added by hand. */
  image?: string
  /** Added by hand, so a calendar refresh keeps it. */
  manual?: boolean
}

export interface GachaInfoAttr {
  /** element and class drive the roster filters. */
  kind: 'element' | 'class' | 'weapon' | 'faction' | 'other'
  /** Translation key. */
  label: string
  value: string
}

export interface GachaInfoEntry {
  /** "Elemental Skill", "Ultimate", "Talent"… (translation key). */
  kind?: string
  name: string
  description: string
  /** Remote URL. */
  icon?: string
}

export interface GachaUnitInfo {
  /** Where it came from, for the page footer. */
  source: string
  fetchedAt: number
  intro?: string
  attributes: GachaInfoAttr[]
  skills: GachaInfoEntry[]
  /** What each duplicate level unlocks (C1, E2, P3…). */
  dupes: (GachaInfoEntry & { level: number })[]
  lore: { title: string; text: string }[]
  /** A portrait URL the source offers, used when the unit has none. */
  portrait?: string
  /** MM-DD, where the game gives one. */
  birthday?: string
  /** Everything ascension takes, added up. */
  materials?: GachaMaterial[]
  /** Modules (Arknights): gear that raises stats and changes the trait or a talent. */
  modules?: GachaModule[]
}

export interface GachaModule {
  id: string
  name: string
  /** "SWO-X": the branch's code and the module's letter. */
  type: string
  /** The module type's icon, then its picture; web addresses until saved. */
  icon?: string
  art?: string
  /** Level 1 to 3: what each adds. */
  levels: { level: number; stats: { label: string; value: string }[]; changes: string[] }[]
}

export interface GachaMaterial {
  name: string
  count: number
  /** Remote URL, saved locally like the skill icons. */
  icon?: string
}
