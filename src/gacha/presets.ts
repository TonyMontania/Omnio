// Banner rules of well-known gacha games, to start a game with. They're
// the commonly cited numbers; every value stays editable per game.

import type { GachaBanner, GachaGame } from '../types/gacha'

type BannerSpec = Omit<GachaBanner, 'id'>

export interface GachaPreset {
  id: string
  title: string
  color: string
  banners: BannerSpec[]
  dupeNames: { character: string; weapon: string }
  /** Subdomain of its Fandom wiki. */
  wiki: string
}

const five = (name: string, hardPity: number, softPity: number | undefined, guarantee: boolean, gives: 'character' | 'weapon' = 'character'): BannerSpec =>
  ({ name, hardPity, softPity, topRarity: 5, guarantee, minorPity: 10, gives })

export const GACHA_PRESETS: GachaPreset[] = [
  {
    id: 'genshin', title: 'Genshin Impact', color: '#6f9fd8',
    dupeNames: { character: 'C', weapon: 'R' }, wiki: 'genshin-impact',
    banners: [
      { ...five('Character event', 90, 74, true), sourceType: '301' },
      { ...five('Weapon event', 80, 63, true, 'weapon'), sourceType: '302' },
      { ...five('Chronicled wish', 90, 74, true), sourceType: '500' },
      { ...five('Standard', 90, 74, false), sourceType: '200' },
    ],
  },
  {
    id: 'hsr', title: 'Honkai: Star Rail', color: '#b38be0',
    dupeNames: { character: 'E', weapon: 'S' }, wiki: 'honkai-star-rail',
    banners: [
      { ...five('Character event', 90, 74, true), sourceType: '11' },
      { ...five('Light cone event', 80, 66, true, 'weapon'), sourceType: '12' },
      { ...five('Standard', 90, 74, false), sourceType: '1' },
    ],
  },
  {
    id: 'zzz', title: 'Zenless Zone Zero', color: '#e0b43a',
    dupeNames: { character: 'M', weapon: 'P' }, wiki: 'zenless-zone-zero',
    banners: [
      five('Exclusive channel', 90, 74, true),
      five('W-Engine channel', 80, 64, true, 'weapon'),
      five('Standard', 90, 74, false),
    ],
  },
  {
    id: 'wuwa', title: 'Wuthering Waves', color: '#5fc4b8',
    dupeNames: { character: 'S', weapon: 'R' }, wiki: 'wutheringwaves',
    banners: [
      five('Featured resonator', 80, 66, true),
      five('Featured weapon', 80, 66, false, 'weapon'),
      five('Standard', 80, 66, false),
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
    banners: banners.map((b) => ({ ...b, id: crypto.randomUUID() })),
    pulls: [],
    createdAt: Date.now(),
  }
}
