import { describe, expect, it } from 'vitest'
import { toItem, type FieldTarget } from './GenericImporter'

describe('CSV import into the collection libraries', () => {
  const mapping: FieldTarget[] = ['title', 'status', 'pricePaid', 'shop', 'copies', 'set', 'maker']

  it('fills a trading card with its status, price, copies and set', () => {
    const item = toItem(['Charizard', 'Pre-order', '$12.50', 'Local store', '3', 'Base Set', 'x'], mapping, 'tcg_cards')
    expect(item).toMatchObject({ categoryId: 'tcg_cards', ownStatus: 'preordered', pricePaid: '12.50', shop: 'Local store', cardQuantity: '3', cardSet: 'Base Set' })
    expect(item?.figMaker).toBeUndefined()
    expect(item?.mangaStatus).toBeUndefined()
  })

  it('fills a figure with its maker and keeps unknown statuses out', () => {
    const item = toItem(['Saber', 'something else', '', '', '', '', 'Good Smile Company'], mapping, 'figures')
    expect(item).toMatchObject({ figMaker: 'Good Smile Company' })
    expect(item?.ownStatus).toBeUndefined()
    expect(item?.cardSet).toBeUndefined()
  })

  it('reads visual novel statuses into their own field', () => {
    const item = toItem(['Steins;Gate', 'Playing'], ['title', 'status'], 'visual_novels')
    expect(item?.mangaStatus).toBeUndefined()
    expect(item?.visualNovelStatus).toBeDefined()
  })
})
