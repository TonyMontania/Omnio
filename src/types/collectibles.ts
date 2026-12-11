// Fields of the collection libraries: board games, figures and trading
// cards. They share one shape (what you own, what you paid, where it came
// from) and add a few fields of their own, so the editor and the detail
// view are shared too (components/collectibles).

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
}

/** Every key of CollectibleFields, for copying them in and out of the editor. */
export const COLLECTIBLE_KEYS = [
  'ownStatus', 'pricePaid', 'priceCurrency', 'shop', 'acquiredAt',
  'bgPlayersMin', 'bgPlayersMax', 'bgPlayTime', 'bgMinAge', 'bgWeight', 'bgDesigners', 'bgMechanics', 'bggId', 'bgPlays',
  'figMaker', 'figLine', 'figScale', 'figCharacter', 'figSeries', 'figSculptor', 'figHeight', 'figJan', 'figBoxed',
] as const satisfies readonly (keyof CollectibleFields)[]

// Compile error when a field above is missing from COLLECTIBLE_KEYS.
type MissingKeys = Exclude<keyof CollectibleFields, (typeof COLLECTIBLE_KEYS)[number]>
export const _allCollectibleKeysListed: MissingKeys extends never ? true : MissingKeys = true
