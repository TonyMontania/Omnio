// Banner rules of well-known gacha games, to start a game with. They're
// the commonly cited numbers; every value stays editable per game.

import type { GachaBanner, GachaGame } from '../types/gacha'

type BannerSpec = Omit<GachaBanner, 'id'>

export interface GachaPreset {
  id: string
  title: string
  color: string
  banners: BannerSpec[]
}

const five = (name: string, hardPity: number, softPity: number | undefined, guarantee: boolean): BannerSpec =>
  ({ name, hardPity, softPity, topRarity: 5, guarantee, minorPity: 10 })

export const GACHA_PRESETS: GachaPreset[] = [
  {
    id: 'genshin', title: 'Genshin Impact', color: '#6f9fd8',
    banners: [
      five('Character event', 90, 74, true),
      five('Weapon event', 80, 63, true),
      five('Chronicled wish', 90, 74, true),
      five('Standard', 90, 74, false),
    ],
  },
  {
    id: 'hsr', title: 'Honkai: Star Rail', color: '#b38be0',
    banners: [
      five('Character event', 90, 74, true),
      five('Light cone event', 80, 66, true),
      five('Standard', 90, 74, false),
    ],
  },
  {
    id: 'zzz', title: 'Zenless Zone Zero', color: '#e0b43a',
    banners: [
      five('Exclusive channel', 90, 74, true),
      five('W-Engine channel', 80, 64, true),
      five('Standard', 90, 74, false),
    ],
  },
  {
    id: 'wuwa', title: 'Wuthering Waves', color: '#5fc4b8',
    banners: [
      five('Featured resonator', 80, 66, true),
      five('Featured weapon', 80, 66, false),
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
    banners: banners.map((b) => ({ ...b, id: crypto.randomUUID() })),
    pulls: [],
    createdAt: Date.now(),
  }
}
