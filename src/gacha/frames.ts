import type { GachaGame } from '../types/gacha'

const RARITY_COLORS: Record<string, Record<number, string>> = {
  genshin: { 5: '#d99a4e', 4: '#9a7ad6', 3: '#5b8fc9' },
  hsr: { 5: '#d6a35c', 4: '#9d7be0', 3: '#5f9bd6' },
  zzz: { 5: '#ffb81c', 4: '#b65cff', 3: '#2fb6ff' },
  wuwa: { 5: '#f2c94c', 4: '#b98aff', 3: '#6fb3e8' },
  arknights: { 6: '#ff8a2a', 5: '#ffcf2e', 4: '#cfb2ff', 3: '#2fb8f0', 2: '#d6e04a', 1: '#a3a3a3' },
  endfield: { 6: '#ff6f2c', 5: '#ffd21f', 4: '#a678ff', 3: '#3fb6e8' },
  nikke: { 3: '#ffc94d', 2: '#c08bff', 1: '#6ab0ff' },
  makedrama: { 5: '#ff7ab8', 4: '#f5c542', 3: '#f5c542', 2: '#b9c2cf', 1: '#c98a5a' },
}

export function rarityColor(game: Pick<GachaGame, 'preset'>, rarity: number): string | undefined {
  return RARITY_COLORS[game.preset ?? '']?.[rarity]
}

export const AK_ARTS = 'https://raw.githubusercontent.com/ArknightsAssets/ArknightsAssets2/cn/assets/dyn/arts/'
export const AK_CLASS_ICON: Record<string, string> = {
  caster: 'caster', medic: 'medic', vanguard: 'pioneer', sniper: 'sniper', specialist: 'special', supporter: 'support', defender: 'tank', guard: 'warrior',
}

export function framedArt(game: Pick<GachaGame, 'preset'>, url: string | undefined): string | undefined {
  if (!url || game.preset !== 'arknights') return url
  return url.replace(/\/charavatars\/(char_[^/]+)\.png$/, '/charportraits/$1_1.png')
}

export const frameOf = (game: Pick<GachaGame, 'preset'>) => (game.preset && RARITY_COLORS[game.preset] ? game.preset : null)
