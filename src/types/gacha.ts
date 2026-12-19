export interface GachaBanner {
  id: string
  name: string
  hardPity: number
  softPity?: number
  topRarity: number
  guarantee: boolean
  minorPity?: number
  gives?: GachaUnitKind
  sourceType?: string
  lastImportedId?: string
  spark?: number
  pityCarries?: boolean
  mileage?: boolean
  focus?: number
}

export type GachaUnitKind = 'character' | 'weapon' | 'bangboo'

export interface DupeRange { from: number; max: number }
export interface DupeNames { character: string; weapon: string; bangboo?: string }
export interface DupeScale { character: DupeRange; weapon: DupeRange; bangboo?: DupeRange }

export interface StarScale {
  max: number
  shard: string
  costs: number[]
}

export interface LevelRange { min: number; max: number }

export interface GachaUnit {
  id: string
  name: string
  kind: GachaUnitKind
  rarity: number
  baseCopies: number
  notes?: string
  portrait?: string
  /** The portrait was chosen by hand (gallery or the pencil), so it wins over the game's own card art. */
  portraitPicked?: boolean
  /** Where the chosen portrait is centred (percent of its width and height) and how far it is zoomed in. */
  portraitFocus?: GachaFocus
  info?: GachaUnitInfo
  wanted?: boolean
  sourceId?: string
  level?: number
  elite?: number
  skin?: string
  modules?: Record<string, number>
  stars?: number
  shards?: number
  skillLevels?: Record<string, number>
  createdAt: number
}

export interface GachaPull {
  id: string
  bannerId: string
  date: string
  count: number
  rarity: number
  name?: string
  lostFiftyFifty?: boolean
  baseline?: boolean
  guaranteed?: boolean
  imported?: boolean
  bannerStart?: boolean
  note?: string
  image?: string
  createdAt: number
}

export interface GachaGame {
  id: string
  title: string
  preset?: string
  color?: string
  cover?: string
  poster?: string
  wiki?: string
  wikis?: string[]
  installDir?: string
  server?: string
  uid?: string
  friendCode?: string
  account?: string
  presetRev?: number
  banners: GachaBanner[]
  pulls: GachaPull[]
  units?: GachaUnit[]
  dupeNames?: DupeNames
  dupeScale?: DupeScale
  starScale?: StarScale
  skillRange?: LevelRange
  playerLevel?: number
  playerLevelMax?: number
  plan?: GachaPlan
  events?: GachaEvent[]
  eventsFetchedAt?: number
  createdAt: number
  updatedAt?: number
}

export interface GachaPlan {
  currency: number
  tickets: number
  perPull: number
  daily: number
  until?: string
  extra?: Record<string, number>
  custom?: { id: string; name: string; pulls: number; general?: boolean }[]
}

export interface GachaEvent {
  id: string
  title: string
  kind: 'banner' | 'event' | 'challenge'
  startAt?: number
  endAt?: number
  featured?: string[]
  image?: string
  manual?: boolean
}

export interface GachaInfoAttr {
  kind: 'element' | 'class' | 'weapon' | 'faction' | 'other'
  label: string
  value: string
  icon?: string
}

export interface GachaInfoEntry {
  kind?: string
  name: string
  description: string
  icon?: string
}

export interface GachaUnitInfo {
  source: string
  fetchedAt: number
  /** Bumped when the loaders start reading more; older saved info gets fetched again. */
  version?: number
  intro?: string
  attributes: GachaInfoAttr[]
  skills: GachaInfoEntry[]
  dupes: (GachaInfoEntry & { level: number })[]
  lore: { title: string; text: string }[]
  portrait?: string
  birthday?: string
  materials?: GachaMaterial[]
  modules?: GachaModule[]
}

export interface GachaModule {
  id: string
  name: string
  type: string
  icon?: string
  art?: string
  levels: { level: number; stats: { label: string; value: string }[]; changes: string[] }[]
}

export interface GachaFocus { x: number; y: number; zoom: number }

export type GachaMaterialGroup = 'ascension' | 'level' | 'skills' | 'mastery'

export interface GachaMaterial {
  name: string
  count: number
  icon?: string
  group?: GachaMaterialGroup
  /** 1 (common) to 6, as the game colours the item. */
  rarity?: number
  /** The game's own inventory order, lowest first. */
  order?: number
}
