import { describe, expect, it } from 'vitest'
import { viewingSummary } from './viewings'

const id = (s: string) => s

describe('viewingSummary', () => {
  it('adds the ticket details for a cinema viewing', () => {
    expect(viewingSummary({ id: '1', createdAt: 0, format: 'theater', screen: 'imax', location: 'Cinema City', seat: 'H12', price: '$12' }, id))
      .toBe('Theater / cinema · IMAX · Cinema City · Seat H12 · $12')
  })

  it('leaves ticket details out of other viewings', () => {
    expect(viewingSummary({ id: '2', createdAt: 0, format: 'streaming', screen: 'imax', seat: 'H12', location: 'Home' }, id))
      .toBe('Streaming · Home')
    expect(viewingSummary({ id: '3', createdAt: 0 }, id)).toBe('')
  })
})
