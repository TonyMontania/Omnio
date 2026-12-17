export type CardGame = 'magic' | 'pokemon' | 'yugioh' | 'other'
export type CardCondition = 'mint' | 'near_mint' | 'excellent' | 'good' | 'played' | 'poor'

export type OwnStatus = 'wishlist' | 'preordered' | 'owned' | 'sold'

export interface BoardGamePlay {
  id: string
  date: string
  players?: string[]
  winner?: string
  minutes?: number
  note?: string
}

export interface CollectibleFields {
  ownStatus?: OwnStatus
  pricePaid?: string
  priceCurrency?: string
  shop?: string
  acquiredAt?: string

  bgPlayersMin?: string
  bgPlayersMax?: string
  bgPlayTime?: string
  bgMinAge?: string
  bgWeight?: string
  bgDesigners?: string[]
  bgMechanics?: string[]
  bggId?: string
  bgPlays?: BoardGamePlay[]

  figMaker?: string
  figLine?: string
  figScale?: string
  figCharacter?: string
  figSeries?: string
  figSculptor?: string
  figHeight?: string
  figJan?: string
  figBoxed?: boolean

  cardGame?: CardGame
  cardSet?: string
  cardSetCode?: string
  cardNumber?: string
  cardRarity?: string
  cardType?: string
  cardArtist?: string
  cardQuantity?: string
  cardFoil?: boolean
  cardCondition?: CardCondition
  cardLanguage?: string
  cardPrice?: string
  cardPriceCurrency?: string
  cardPriceAt?: string
  cardApiId?: string
}

export const COLLECTIBLE_KEYS = [
  'ownStatus', 'pricePaid', 'priceCurrency', 'shop', 'acquiredAt',
  'bgPlayersMin', 'bgPlayersMax', 'bgPlayTime', 'bgMinAge', 'bgWeight', 'bgDesigners', 'bgMechanics', 'bggId', 'bgPlays',
  'figMaker', 'figLine', 'figScale', 'figCharacter', 'figSeries', 'figSculptor', 'figHeight', 'figJan', 'figBoxed',
  'cardGame', 'cardSet', 'cardSetCode', 'cardNumber', 'cardRarity', 'cardType', 'cardArtist', 'cardQuantity', 'cardFoil',
  'cardCondition', 'cardLanguage', 'cardPrice', 'cardPriceCurrency', 'cardPriceAt', 'cardApiId',
] as const satisfies readonly (keyof CollectibleFields)[]

type MissingKeys = Exclude<keyof CollectibleFields, (typeof COLLECTIBLE_KEYS)[number]>
export const _allCollectibleKeysListed: MissingKeys extends never ? true : MissingKeys = true
