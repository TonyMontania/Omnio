// Fields of the collection libraries: board games, figures and trading
// cards. They share one shape (what you own, what you paid, where it came
// from) and add a few fields of their own, so the editor and the detail
// view are shared too (components/collectibles).

/** Card games with a card database behind them. */
export type CardGame = 'magic' | 'pokemon' | 'yugioh' | 'other'
export type CardCondition = 'mint' | 'near_mint' | 'excellent' | 'good' | 'played' | 'poor'

/** Where an item of a collection library stands. */
export type OwnStatus = 'wishlist' | 'preordered' | 'owned' | 'sold'

/** One game night: a board game played on a day. */
export interface BoardGamePlay {
  id: string
  /** YYYY-MM-DD. */
  date: string
  players?: string[]
  winner?: string
  minutes?: number
  note?: string
}

export interface CollectibleFields {
  ownStatus?: OwnStatus
  /** What you paid, as typed (a number). */
  pricePaid?: string
  /** ISO currency of `pricePaid` (USD, EUR, JPY…). */
  priceCurrency?: string
  shop?: string
  /** Day it arrived (YYYY-MM-DD). */
  acquiredAt?: string

  // -- Board games --
  bgPlayersMin?: string
  bgPlayersMax?: string
  /** Typical length in minutes. */
  bgPlayTime?: string
  bgMinAge?: string
  /** BoardGameGeek weight, 1 (light) to 5 (heavy). */
  bgWeight?: string
  bgDesigners?: string[]
  bgMechanics?: string[]
  bggId?: string
  bgPlays?: BoardGamePlay[]

  // -- Figures --
  /** Who made it (Good Smile Company, Kotobukiya…). */
  figMaker?: string
  /** Product line (Nendoroid, figma, Pop Up Parade…). */
  figLine?: string
  /** 1/7, 1/8… or "Non-scale". */
  figScale?: string
  figCharacter?: string
  /** The work the character comes from. */
  figSeries?: string
  figSculptor?: string
  /** Height in millimetres. */
  figHeight?: string
  /** Barcode (JAN / EAN). */
  figJan?: string
  /** Still in its box. */
  figBoxed?: boolean

  // -- Trading cards --
  cardGame?: CardGame
  cardSet?: string
  cardSetCode?: string
  /** Collector number within the set. */
  cardNumber?: string
  cardRarity?: string
  /** Type line (Creature — Elf, Pokémon · Basic, Spell Card…). */
  cardType?: string
  cardArtist?: string
  /** Copies you have. */
  cardQuantity?: string
  cardFoil?: boolean
  cardCondition?: CardCondition
  cardLanguage?: string
  /** Market price of one copy. */
  cardPrice?: string
  cardPriceCurrency?: string
  /** Day the market price was checked (YYYY-MM-DD). */
  cardPriceAt?: string
  /** The card's id in its game's database (Scryfall, Pokémon TCG, YGOPRODeck). */
  cardApiId?: string
}

/** Every key of CollectibleFields, for copying them in and out of the editor. */
export const COLLECTIBLE_KEYS = [
  'ownStatus', 'pricePaid', 'priceCurrency', 'shop', 'acquiredAt',
  'bgPlayersMin', 'bgPlayersMax', 'bgPlayTime', 'bgMinAge', 'bgWeight', 'bgDesigners', 'bgMechanics', 'bggId', 'bgPlays',
  'figMaker', 'figLine', 'figScale', 'figCharacter', 'figSeries', 'figSculptor', 'figHeight', 'figJan', 'figBoxed',
  'cardGame', 'cardSet', 'cardSetCode', 'cardNumber', 'cardRarity', 'cardType', 'cardArtist', 'cardQuantity', 'cardFoil',
  'cardCondition', 'cardLanguage', 'cardPrice', 'cardPriceCurrency', 'cardPriceAt', 'cardApiId',
] as const satisfies readonly (keyof CollectibleFields)[]

// Compile error when a field above is missing from COLLECTIBLE_KEYS.
type MissingKeys = Exclude<keyof CollectibleFields, (typeof COLLECTIBLE_KEYS)[number]>
export const _allCollectibleKeysListed: MissingKeys extends never ? true : MissingKeys = true
