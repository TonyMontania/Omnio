import { describe, expect, it } from 'vitest'
import { cardPatch, cardValue, fromPokemon, fromScryfall, fromYgo, parseResults } from './cards'

describe('Scryfall', () => {
  it('reads a printing with USD prices', () => {
    const hit = fromScryfall({
      id: 'abc-1', name: 'Lightning Bolt', set: 'm10', set_name: 'Magic 2010', collector_number: '146', rarity: 'common',
      type_line: 'Instant', artist: 'Christopher Moeller', released_at: '2009-07-17', oracle_text: 'Deal 3 damage.',
      image_uris: { normal: 'https://img/n.jpg' }, prices: { usd: '1.50', usd_foil: '12.004', eur: '1.2' },
    })
    expect(hit).toMatchObject({ id: 'abc-1', set: 'Magic 2010', setCode: 'M10', number: '146', rarity: 'Common', price: '1.5', foilPrice: '12', currency: 'USD', image: 'https://img/n.jpg' })
  })

  it('reads double-faced cards and falls back to euros', () => {
    const hit = fromScryfall({ id: 'x', name: 'Delver // Insectile', card_faces: [{ oracle_text: 'A', image_uris: { normal: 'f.jpg' } }, { oracle_text: 'B' }], prices: { usd: null, eur: '0.3' } })
    expect(hit).toMatchObject({ text: 'A\n\nB', image: 'f.jpg', price: '0.3', currency: 'EUR' })
  })
})

describe('Pokémon TCG', () => {
  it('reads a card with TCGplayer prices', () => {
    const hit = fromPokemon({
      id: 'base1-4', name: 'Charizard', supertype: 'Pokémon', subtypes: ['Stage 2'], number: '4', rarity: 'Rare Holo', artist: 'Mitsuhiro Arita',
      set: { name: 'Base', id: 'base1', ptcgoCode: 'BS', releaseDate: '1999/01/09' }, images: { small: 's.png', large: 'l.png' },
      tcgplayer: { prices: { holofoil: { market: 350.5 } } },
    })
    expect(hit).toMatchObject({ setCode: 'BS', type: 'Pokémon · Stage 2', released: '1999-01-09', image: 'l.png', price: '350.5', foilPrice: '350.5', currency: 'USD' })
  })

  it('uses Cardmarket euros when TCGplayer has nothing', () => {
    expect(fromPokemon({ id: 'a', name: 'B', cardmarket: { prices: { averageSellPrice: 2 } } })).toMatchObject({ price: '2', currency: 'EUR' })
  })
})

describe('YGOPRODeck', () => {
  it('gives one hit per printing', () => {
    const hits = fromYgo({
      id: 46986414, name: 'Dark Magician', type: 'Normal Monster', race: 'Spellcaster', desc: 'The ultimate wizard.',
      card_images: [{ image_url: 'dm.jpg' }], card_prices: [{ tcgplayer_price: '0.25' }],
      card_sets: [{ set_name: 'Legend of Blue Eyes', set_code: 'LOB-EN005', set_rarity: 'Ultra Rare', set_price: '30.1' }, { set_name: 'Promo', set_code: 'P-1', set_rarity: 'Common', set_price: '0' }],
    })
    expect(hits).toHaveLength(2)
    expect(hits[0]).toMatchObject({ key: 'yugioh:46986414:LOB-EN005', setCode: 'LOB', number: 'LOB-EN005', rarity: 'Ultra Rare', price: '30.1', currency: 'USD', type: 'Normal Monster · Spellcaster' })
    expect(hits[1].price).toBe('0.25')
  })

  it('keeps a card that was never printed in a set', () => {
    expect(fromYgo({ id: 1, name: 'X' })).toHaveLength(1)
  })
})

describe('results and patch', () => {
  it('treats "nothing found" as no results', () => {
    expect(parseResults('magic', null)).toEqual([])
    expect(parseResults('pokemon', { data: [{ id: 'a', name: 'B' }, { name: 'no id' }] })).toHaveLength(1)
  })

  it('fills the editor and dates the price', () => {
    const patch = cardPatch({ key: 'k', game: 'magic', id: 'i', name: 'Bolt', price: '1', foilPrice: '5', currency: 'USD' }, true)
    expect(patch).toMatchObject({ title: 'Bolt', cardGame: 'magic', cardApiId: 'i', cardPrice: '5', cardPriceCurrency: 'USD' })
    expect(patch.cardPriceAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(cardPatch({ key: 'k', game: 'magic', id: 'i', name: 'Bolt' }).cardPriceCurrency).toBeUndefined()
  })

  it('values copies at market price', () => {
    expect(cardValue({ cardPrice: '2.5', cardQuantity: '4' })).toBe(10)
    expect(cardValue({ cardPrice: '2.5' })).toBe(2.5)
    expect(cardValue({})).toBe(0)
  })
})
