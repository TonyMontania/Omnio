// What each well-known gacha game has: its banners and their rules (as
// each game's wiki explains them), what it can give (Arknights only has
// operators), what it calls them, its rarities, servers and account ids.
// Every banner value stays editable per game.

import type { DupeNames, GachaBanner, GachaGame, GachaUnitKind, LevelRange, StarScale } from '../types/gacha'

type BannerSpec = Omit<GachaBanner, 'id'> & {
  /** Names an older version of the preset used for this banner. */
  aliases?: string[]
}

export interface KindNames { one: string; many: string }

export interface GachaServer { id: string; name: string }

export interface GachaPreset {
  id: string
  title: string
  color: string
  banners: BannerSpec[]
  dupeNames: DupeNames
  /** Its wiki, for portraits: a Fandom subdomain or a wiki.gg host. */
  wiki?: string
  dupeScale?: GachaGame['dupeScale']
  /** What the game calls the character duplicate unlocks. */
  dupeTitle?: string
  /** How the game writes a duplicate level, when it isn't a letter and a number (NIKKE's LB2, Core 3). */
  dupeLabel?: (level: number) => string
  /** What the game's banners can give. */
  kinds: GachaUnitKind[]
  /** What the game calls each kind, when it isn't "Character" / "Weapon". */
  names?: Partial<Record<GachaUnitKind, KindNames>>
  /** Rarities each kind comes in, highest first. */
  rarities: Partial<Record<GachaUnitKind, number[]>>
  /** Letters the game shows instead of stars (Zenless Zone Zero's S, A, B). */
  ranks?: Record<number, string>
  servers: GachaServer[]
  /** The account's id: what the game calls it and how it's written. */
  uid: {
    /** Its name in the game, when it isn't "UID". */
    label?: string
    /** Shown under the field. */
    hint: string
    /** Digits it can have, when it's only digits. */
    digits?: [number, number]
    /** Its shape, when it isn't only digits. */
    pattern?: RegExp
    /** The server an id belongs to, where its first digits say so. */
    serverOf?: (uid: string) => string | undefined
  }
  /**
   * The code other players add you with, for games where it isn't the
   * id itself (Arknights' "Name#1234"). Left out when friends are added
   * by the id.
   */
  friend?: { label: string; hint: string; pattern: RegExp }
  /** Titles of the character page tabs. */
  tabs: { skills: string; talents?: string; story: string }
  /** Characters climb stars with their own shards instead of copies. */
  stars?: StarScale
  /**
   * Skill levels: the usual range, skills that don't level (by kind),
   * lower tops for some kinds, and whether a level belongs to a whole
   * kind (Zenless Zone Zero levels Basic Attack, Dodge… as a group).
   */
  skills?: LevelRange & { fixed?: string[]; caps?: Record<string, number>; byKind?: boolean }
  /** The account's level: what the game calls it and its cap, if it has one. */
  player?: { label: string; max?: number }
}

// Genshin Impact and Honkai: Star Rail UIDs start with their server's digit.
const hoyoServer = (uid: string) => {
  if (!/^\d{9}$/.test(uid)) return undefined
  return ({ 6: 'america', 7: 'europe', 8: 'asia', 9: 'tw', 1: 'cn', 2: 'cn', 3: 'cn', 4: 'cn', 5: 'bilibili' } as Record<string, string>)[uid[0]]
}
// Zenless Zone Zero's 10-digit UIDs start with two digits for the server; China's have 8.
const zzzServer = (uid: string) => {
  if (/^\d{8}$/.test(uid)) return 'cn'
  if (!/^\d{10}$/.test(uid)) return undefined
  return ({ 10: 'america', 13: 'asia', 15: 'europe', 17: 'tw' } as Record<string, string>)[uid.slice(0, 2)]
}
const HOYO_SERVERS: GachaServer[] = [
  { id: 'america', name: 'America' }, { id: 'europe', name: 'Europe' }, { id: 'asia', name: 'Asia' },
  { id: 'tw', name: 'TW, HK, MO' }, { id: 'cn', name: 'China' },
]

const six = (name: string, hardPity: number, softPity: number | undefined, extra: Partial<BannerSpec> = {}): BannerSpec =>
  ({ name, hardPity, softPity, topRarity: 6, guarantee: false, gives: 'character', ...extra })

const five = (name: string, hardPity: number, softPity: number | undefined, guarantee: boolean, gives: GachaUnitKind = 'character'): BannerSpec =>
  ({ name, hardPity, softPity, topRarity: 5, guarantee, minorPity: 10, gives })

// SSR, SR and R: the roster sorts them as 3, 2 and 1.
const LETTER_RANKS = { 3: 'SSR', 2: 'SR', 1: 'R' }

/**
 * A banner with no hard pity whose featured unit can be bought with the
 * mileage its pulls earn (`spark`); mileage carries between banners, so
 * the count starts again when it's spent, not with each banner.
 */
const mileage = (name: string, spark: number, extra: Partial<BannerSpec> = {}): BannerSpec =>
  ({ name, hardPity: 0, topRarity: 3, guarantee: false, gives: 'character', spark, mileage: true, ...extra })

export const GACHA_PRESETS: GachaPreset[] = [
  {
    id: 'genshin', title: 'Genshin Impact', color: '#6f9fd8', dupeTitle: 'Constellations',
    dupeNames: { character: 'C', weapon: 'R' }, wiki: 'genshin-impact',
    kinds: ['character', 'weapon'],
    rarities: { character: [5, 4], weapon: [5, 4, 3] },
    servers: [...HOYO_SERVERS, { id: 'bilibili', name: 'China (Bilibili)' }],
    uid: { hint: '9 or 10 digits, on the bottom right of the screen; friends add you with it.', digits: [9, 10], serverOf: hoyoServer },
    tabs: { skills: 'Talents', story: 'Story' },
    skills: { min: 1, max: 10, fixed: ['Passive Talent'] },
    player: { label: 'Adventure Rank', max: 60 },
    banners: [
      { ...five('Character event', 90, 74, true), sourceType: '301' },
      { ...five('Weapon event', 80, 63, true, 'weapon'), sourceType: '302' },
      { ...five('Chronicled wish', 90, 74, true), sourceType: '500' },
      { ...five('Standard', 90, 74, false), sourceType: '200' },
    ],
  },
  {
    id: 'hsr', title: 'Honkai: Star Rail', color: '#b38be0', dupeTitle: 'Eidolons',
    dupeNames: { character: 'E', weapon: 'S' }, wiki: 'honkai-star-rail',
    kinds: ['character', 'weapon'],
    names: { weapon: { one: 'Light Cone', many: 'Light Cones' } },
    rarities: { character: [5, 4], weapon: [5, 4, 3] },
    servers: [...HOYO_SERVERS, { id: 'bilibili', name: 'China (Bilibili)' }],
    uid: { hint: '9 digits; the first one says the server. Friends add you with it.', digits: [9, 9], serverOf: hoyoServer },
    tabs: { skills: 'Traces', story: 'Story' },
    skills: { min: 1, max: 10, fixed: ['Technique'], caps: { 'Basic ATK': 6 } },
    player: { label: 'Trailblaze Level', max: 70 },
    banners: [
      { ...five('Character event', 90, 74, true), sourceType: '11' },
      { ...five('Light cone event', 80, 66, true, 'weapon'), sourceType: '12' },
      { ...five('Standard', 90, 74, false), sourceType: '1' },
    ],
  },
  {
    id: 'zzz', title: 'Zenless Zone Zero', color: '#e0b43a', dupeTitle: 'Mindscape Cinema',
    dupeNames: { character: 'M', weapon: 'P', bangboo: 'R' }, wiki: 'zenless-zone-zero',
    kinds: ['character', 'weapon', 'bangboo'],
    names: { character: { one: 'Agent', many: 'Agents' }, weapon: { one: 'W-Engine', many: 'W-Engines' } },
    rarities: { character: [5, 4], weapon: [5, 4, 3], bangboo: [5, 4] },
    ranks: { 5: 'S', 4: 'A', 3: 'B' },
    servers: HOYO_SERVERS,
    uid: { hint: '10 digits (8 in China), on your profile; the first two say the server. Friends add you with it.', digits: [8, 10], serverOf: zzzServer },
    tabs: { skills: 'Skills', story: 'Agent Intel' },
    skills: { min: 1, max: 12, caps: { 'Core Skill': 7 }, byKind: true },
    player: { label: 'Inter-Knot Level', max: 60 },
    banners: [
      { ...five('Exclusive channel', 90, 74, true), sourceType: '2' },
      { ...five('W-Engine channel', 80, 64, true, 'weapon'), sourceType: '3' },
      { ...five('Standard', 90, 74, false), sourceType: '1' },
      { ...five('Bangboo channel', 80, undefined, false, 'bangboo'), sourceType: '5' },
    ],
  },
  {
    id: 'wuwa', title: 'Wuthering Waves', color: '#5fc4b8', dupeTitle: 'Resonance Chain',
    dupeNames: { character: 'S', weapon: 'R' }, wiki: 'wutheringwaves',
    kinds: ['character', 'weapon'],
    names: { character: { one: 'Resonator', many: 'Resonators' } },
    rarities: { character: [5, 4], weapon: [5, 4, 3] },
    servers: [
      { id: 'america', name: 'America' }, { id: 'europe', name: 'Europe' }, { id: 'asia', name: 'Asia' },
      { id: 'sea', name: 'SEA' }, { id: 'hmt', name: 'HK, MO, TW' }, { id: 'cn', name: 'China' },
    ],
    uid: { hint: '9 digits; friends add you with it.', digits: [9, 9] },
    tabs: { skills: 'Forte', story: 'Story' },
    skills: { min: 1, max: 10, fixed: ['Inherent Skill', 'Outro Skill'] },
    player: { label: 'Union Level', max: 80 },
    banners: [
      { ...five('Featured resonator', 80, 66, true), sourceType: '1' },
      { ...five('Featured weapon', 80, 66, false, 'weapon'), sourceType: '2' },
      { ...five('Standard', 80, 66, false), sourceType: '3' },
      { ...five('Standard weapon', 80, 66, false, 'weapon'), sourceType: '4' },
    ],
  },
  {
    // 6★ odds climb 2% a pull after 50 without one, so the 99th is sure.
    // Standard banners share their pity, and so do Kernel banners; after
    // 150 pulls on one run the next 6★ is a featured one (Focused
    // Selection). Each Limited, Special and crossover banner keeps its
    // own: Limited ones let you take the featured 6★ after 300 pulls,
    // crossover ones give it within 120. Arknights has no weapons.
    id: 'arknights', title: 'Arknights', color: '#e0e0e0', dupeTitle: 'Potential',
    dupeNames: { character: 'P', weapon: 'R' }, wiki: 'arknights.wiki.gg',
    dupeScale: { character: { from: 1, max: 6 }, weapon: { from: 1, max: 5 } },
    kinds: ['character'],
    names: { character: { one: 'Operator', many: 'Operators' } },
    rarities: { character: [6, 5, 4, 3, 2, 1] },
    servers: [
      { id: 'global', name: 'Global' }, { id: 'jp', name: 'Japan' }, { id: 'kr', name: 'Korea' },
      { id: 'tw', name: 'Taiwan' }, { id: 'cn', name: 'China' }, { id: 'bilibili', name: 'China (Bilibili)' },
    ],
    uid: { hint: 'The number under your name in the lobby.', digits: [6, 12] },
    friend: { label: 'Friend ID', hint: 'Your nickname, # and its number, as Doctor#1234: friends search you with it.', pattern: /^[^#\s][^#]*#\d{1,8}$/ },
    tabs: { skills: 'Skills', talents: 'Talents', story: 'Archive' },
    // Levels 1–7, then three masteries.
    skills: { min: 1, max: 10 },
    player: { label: 'Doctor level', max: 120 },
    banners: [
      six('Standard headhunting', 99, 51, { focus: 150 }),
      six('Kernel headhunting', 99, 51, { focus: 150 }),
      six('Limited headhunting', 99, 51, { spark: 300, pityCarries: false }),
      six('Special headhunting', 99, 51, { pityCarries: false }),
      six('Crossover headhunting', 99, 51, { spark: 120, pityCarries: false }),
    ],
  },
  {
    // Operators: a 6★ by the 80th pull, odds climbing 5% a pull after
    // 65; the pity carries between banners of the same type. Chartered
    // and RE-Factor banners make the featured operator sure by the 120th
    // pull of each run. Weapons come in issues of ten: a 6★ by the 4th
    // issue (40 pulls), the featured one by the 8th (80). Operators and
    // weapons both have Potential P0–P5.
    id: 'endfield', title: 'Arknights: Endfield', color: '#f2d21b', dupeTitle: 'Potential',
    dupeNames: { character: 'P', weapon: 'P' }, wiki: 'endfield.wiki.gg',
    dupeScale: { character: { from: 0, max: 5 }, weapon: { from: 0, max: 5 } },
    kinds: ['character', 'weapon'],
    names: { character: { one: 'Operator', many: 'Operators' } },
    rarities: { character: [6, 5, 4], weapon: [6, 5, 4, 3] },
    servers: [{ id: 'asia', name: 'Asia' }, { id: 'ameu', name: 'Americas / Europe' }, { id: 'cn', name: 'China' }],
    uid: { hint: '10 digits, on your profile; friends add you with it.', digits: [8, 12] },
    tabs: { skills: 'Skills', talents: 'Talents', story: 'Profile' },
    skills: { min: 1, max: 12 },
    player: { label: 'Authority Level', max: 60 },
    banners: [
      six('Chartered headhunting', 80, 65, { spark: 120 }),
      six('RE-Factor headhunting', 80, 65, { spark: 120 }),
      six('Basic headhunting', 80, 65, { aliases: ['Standard headhunting'] }),
      six('Arsenal issue', 40, undefined, { gives: 'weapon', spark: 80, pityCarries: false }),
    ],
  },
  {
    // SSR at 4% (2% the featured one on Pick Up), no pity; each Pick Up
    // pull earns a Gold Mileage ticket and 200 buy the featured Nikke.
    // Ten pulls give at least one SR. A copy past the first raises the
    // limit break (LB1–LB3), then the Core (1–7): ten in all.
    id: 'nikke', title: 'Goddess of Victory: NIKKE', color: '#e8524a', dupeTitle: 'Limit Break',
    dupeNames: { character: 'LB', weapon: 'R' }, wiki: 'nikke-goddess-of-victory-international',
    dupeScale: { character: { from: 0, max: 10 }, weapon: { from: 1, max: 5 } },
    dupeLabel: (n) => (n <= 3 ? `LB${n}` : `Core ${n - 3}`),
    kinds: ['character'],
    names: { character: { one: 'Nikke', many: 'Nikkes' } },
    rarities: { character: [3, 2, 1] },
    ranks: LETTER_RANKS,
    servers: [
      { id: 'global', name: 'Global' }, { id: 'na', name: 'North America' }, { id: 'jp', name: 'Japan' },
      { id: 'kr', name: 'Korea' }, { id: 'sea', name: 'SEA' }, { id: 'hmt', name: 'HK, MO, TW' },
    ],
    uid: { hint: 'On your profile, under your nickname.', digits: [6, 20] },
    tabs: { skills: 'Skills', story: 'Story' },
    skills: { min: 1, max: 10, fixed: ['Normal Attack'] },
    // The Commander level cap rises with updates.
    player: { label: 'Commander level' },
    banners: [
      mileage('Pick Up recruit', 200, { minorPity: 10 }),
      { name: 'Ordinary recruit', hardPity: 0, topRarity: 3, guarantee: false, gives: 'character', minorPity: 10 },
    ],
  },
  {
    // 3★ at 3%; on the rate-up summon 2% is the featured one, with no
    // pity: 200 pulls of mileage buy it, and the mileage carries over.
    // The standard summon gives a 3★ by the 200th pull. A repeat pull
    // turns into the partner's Memories (1, 10 or 50 by rarity), which
    // raise its stars up to 5★: 30, 80, 120 and 140 a step. Skills level
    // to 10 and the Burst to 5; the basic attack and passives don't.
    id: 'makedrama', title: 'Make Drama: MAD', color: '#d94f9b', dupeTitle: 'Duplicates',
    dupeNames: { character: '+', weapon: 'R' },
    dupeScale: { character: { from: 0, max: 99 }, weapon: { from: 1, max: 5 } },
    kinds: ['character'],
    names: { character: { one: 'Partner', many: 'Partners' } },
    rarities: { character: [3, 2, 1] },
    servers: [{ id: 'global', name: 'Global' }],
    uid: { label: 'ID', hint: 'Letters and numbers, on your profile.', pattern: /^[A-Za-z0-9]{4,24}$/ },
    friend: { label: 'Friend code', hint: 'Letters and numbers: the code friends add you with, on your profile.', pattern: /^[A-Za-z0-9]{4,24}$/ },
    tabs: { skills: 'Skills', story: 'Profile' },
    stars: { max: 5, shard: 'Memories', costs: [30, 80, 120, 140] },
    skills: { min: 1, max: 10, fixed: ['Normal Attack', 'Passive'], caps: { Ultimate: 5 } },
    player: { label: 'Player level' },
    banners: [
      mileage('Rate-up summon', 200),
      { name: 'Standard summon', hardPity: 200, topRarity: 3, guarantee: false, gives: 'character' },
    ],
  },
]

export const presetOf = (game: Pick<GachaGame, 'preset'> | undefined) => GACHA_PRESETS.find((p) => p.id === game?.preset)

const bannerOf = (spec: BannerSpec): GachaBanner => {
  const banner: GachaBanner & { aliases?: string[] } = { ...spec, id: crypto.randomUUID() }
  delete banner.aliases
  return banner
}

/** Goes up when presets gain banners or rules that games added before should get. */
export const PRESET_REV = 3

/**
 * Banners a preset gained after the game was added, to append; and rules
 * it changed on the ones it has (Arknights' Focused Selection, Endfield's
 * weapon Potential). Done once per revision, so a banner removed by hand
 * stays removed. Null when the game is up to date.
 */
export function presetUpdate(game: GachaGame): Partial<GachaGame> | null {
  const preset = presetOf(game)
  if (!preset || (game.presetRev ?? 1) >= PRESET_REV) return null
  const has = (spec: BannerSpec) => game.banners.find((b) => [spec.name, ...(spec.aliases ?? [])].some((n) => n.toLowerCase() === b.name.toLowerCase()))
  let changed = false
  const banners = game.banners.map((b) => {
    const spec = preset.banners.find((x) => has(x) === b)
    if (!spec) return b
    const next = { ...b }
    for (const k of ['focus', 'spark'] as const) {
      if (spec[k] != null && b[k] == null) { next[k] = spec[k]; changed = true }
    }
    return next
  })
  const missing = preset.banners.filter((spec) => !has(spec))
  if (missing.length) { banners.push(...missing.map(bannerOf)); changed = true }
  const patch: Partial<GachaGame> = { presetRev: PRESET_REV, ...(changed ? { banners } : {}) }
  // Star system, skill range and level cap came with revision 3; set
  // only where the game has none of its own.
  Object.assign(patch, presetLevels(preset, game))
  if (preset.id === 'endfield' && game.dupeNames?.weapon === 'R') {
    patch.dupeNames = preset.dupeNames
    patch.dupeScale = preset.dupeScale
  }
  return patch
}

/** The preset's star system, skill range and level cap, for what the game hasn't set. */
function presetLevels(preset: GachaPreset, game?: Partial<GachaGame>): Partial<GachaGame> {
  const out: Partial<GachaGame> = {}
  if (preset.stars && !game?.starScale) out.starScale = preset.stars
  if (preset.skills && !game?.skillRange) out.skillRange = { min: preset.skills.min, max: preset.skills.max }
  if (preset.player?.max && game?.playerLevelMax == null) out.playerLevelMax = preset.player.max
  return out
}

/** A new game from a preset, or a blank one with a single banner. */
export function newGachaGame(presetId: string | null, title: string, account: { server?: string; uid?: string; friendCode?: string } = {}): GachaGame {
  const preset = GACHA_PRESETS.find((p) => p.id === presetId)
  const banners: BannerSpec[] = preset?.banners ?? [five('Main banner', 90, undefined, true)]
  return {
    ...(account.server ? { server: account.server } : {}),
    ...(account.uid ? { uid: account.uid } : {}),
    ...(account.friendCode ? { friendCode: account.friendCode } : {}),
    id: crypto.randomUUID(),
    title: title.trim() || preset?.title || 'Gacha',
    preset: preset?.id,
    color: preset?.color,
    dupeNames: preset?.dupeNames ?? { character: 'C', weapon: 'R' },
    wiki: preset?.wiki,
    dupeScale: preset?.dupeScale,
    banners: banners.map(bannerOf),
    pulls: [],
    createdAt: Date.now(),
    ...(preset ? { presetRev: PRESET_REV, ...presetLevels(preset) } : {}),
  }
}
