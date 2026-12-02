// Banner rules of well-known gacha games, to start a game with. They're
// the commonly cited numbers; every value stays editable per game.

import type { DupeNames, GachaBanner, GachaGame, GachaUnitKind } from '../types/gacha'

type BannerSpec = Omit<GachaBanner, 'id'>

export interface GachaPreset {
  id: string
  title: string
  color: string
  banners: BannerSpec[]
  dupeNames: DupeNames
  /** Its wiki: a Fandom subdomain or a wiki.gg host. */
  wiki: string
  dupeScale?: GachaGame['dupeScale']
  /** What the game calls the character duplicate unlocks. */
  dupeTitle?: string
}

const six = (name: string, hardPity: number, softPity: number | undefined, extra: Partial<BannerSpec> = {}): BannerSpec =>
  ({ name, hardPity, softPity, topRarity: 6, guarantee: false, gives: 'character', ...extra })

const five = (name: string, hardPity: number, softPity: number | undefined, guarantee: boolean, gives: GachaUnitKind = 'character'): BannerSpec =>
  ({ name, hardPity, softPity, topRarity: 5, guarantee, minorPity: 10, gives })

export const GACHA_PRESETS: GachaPreset[] = [
  {
    id: 'genshin', title: 'Genshin Impact', color: '#6f9fd8', dupeTitle: 'Constellations',
    dupeNames: { character: 'C', weapon: 'R' }, wiki: 'genshin-impact',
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
    banners: [
      { ...five('Character event', 90, 74, true), sourceType: '11' },
      { ...five('Light cone event', 80, 66, true, 'weapon'), sourceType: '12' },
      { ...five('Standard', 90, 74, false), sourceType: '1' },
    ],
  },
  {
    id: 'zzz', title: 'Zenless Zone Zero', color: '#e0b43a', dupeTitle: 'Mindscape Cinema',
    dupeNames: { character: 'M', weapon: 'P', bangboo: 'R' }, wiki: 'zenless-zone-zero',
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
    banners: [
      { ...five('Featured resonator', 80, 66, true), sourceType: '1' },
      { ...five('Featured weapon', 80, 66, false, 'weapon'), sourceType: '2' },
      { ...five('Standard', 80, 66, false), sourceType: '3' },
      { ...five('Standard weapon', 80, 66, false, 'weapon'), sourceType: '4' },
    ],
  },
  {
    // 6★ odds climb 2% a pull after 50 without one, so the 99th is sure.
    // Pity carries between standard banners; each limited run starts
    // its own, with a 300-pull spark for the featured operator.
    id: 'arknights', title: 'Arknights', color: '#e0e0e0', dupeTitle: 'Potential',
    dupeNames: { character: 'P', weapon: 'R' }, wiki: 'arknights.wiki.gg',
    dupeScale: { character: { from: 1, max: 6 }, weapon: { from: 1, max: 5 } },
    banners: [
      six('Standard headhunting', 99, 51),
      six('Limited headhunting', 99, 51, { spark: 300, pityCarries: false }),
    ],
  },
  {
    // Operators: a 6★ by the 80th pull, odds climbing from 65, and the
    // featured one sure by the 120th of each run. Weapons: a 6★ by the 40th.
    id: 'endfield', title: 'Arknights: Endfield', color: '#f2d21b', dupeTitle: 'Potential',
    dupeNames: { character: 'P', weapon: 'R' }, wiki: 'endfield.wiki.gg',
    dupeScale: { character: { from: 0, max: 5 }, weapon: { from: 1, max: 5 } },
    banners: [
      six('Chartered headhunting', 80, 65, { spark: 120 }),
      six('Standard headhunting', 80, 65),
      six('Arsenal issue', 40, undefined, { gives: 'weapon', pityCarries: false }),
    ],
  },
]

/** A new game from a preset, or a blank one with a single banner. */
export function newGachaGame(presetId: string | null, title: string): GachaGame {
  const preset = GACHA_PRESETS.find((p) => p.id === presetId)
  const banners: BannerSpec[] = preset?.banners ?? [five('Main banner', 90, undefined, true)]
  return {
    id: crypto.randomUUID(),
    title: title.trim() || preset?.title || 'Gacha',
    preset: preset?.id,
    color: preset?.color,
    dupeNames: preset?.dupeNames ?? { character: 'C', weapon: 'R' },
    wiki: preset?.wiki,
    dupeScale: preset?.dupeScale,
    banners: banners.map((b) => ({ ...b, id: crypto.randomUUID() })),
    pulls: [],
    createdAt: Date.now(),
  }
}
