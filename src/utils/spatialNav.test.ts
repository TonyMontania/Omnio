import { describe, expect, it } from 'vitest'
import { pickNext, repeatStep, type Box } from './spatialNav'

const box = (left: number, top: number, w = 100, h = 100): Box => ({ left, top, right: left + w, bottom: top + h })

// A 3×2 grid of cards.
const grid = [box(0, 0), box(110, 0), box(220, 0), box(0, 110), box(110, 110), box(220, 110)]

describe('pickNext', () => {
  it('moves through a grid like arrow keys', () => {
    expect(pickNext(grid[0], grid, 'right')).toBe(1)
    expect(pickNext(grid[1], grid, 'down')).toBe(4)
    expect(pickNext(grid[4], grid, 'left')).toBe(3)
    expect(pickNext(grid[5], grid, 'up')).toBe(2)
  })

  it('finds nothing past the edge', () => {
    expect(pickNext(grid[2], grid, 'right')).toBe(-1)
    expect(pickNext(grid[0], grid, 'up')).toBe(-1)
  })

  it('prefers a box in line over a nearer one off to the side', () => {
    const from = box(0, 0)
    const inLine = box(0, 300)
    const aside = box(400, 120)
    expect(pickNext(from, [aside, inLine], 'down')).toBe(1)
  })

  it('reaches a tall neighbour that overlaps vertically', () => {
    const sidebar = box(0, 0, 100, 600)
    const card = box(200, 250)
    expect(pickNext(card, [sidebar], 'left')).toBe(0)
  })
})

describe('repeatStep', () => {
  it('fires on press, waits, then repeats', () => {
    expect(repeatStep(null, 0, 100)).toBe(false)
    expect(repeatStep(1000, 0, 1000)).toBe(true)
    expect(repeatStep(1000, 1000, 1200)).toBe(false)
    expect(repeatStep(1000, 1000, 1400)).toBe(true)
    expect(repeatStep(1000, 1400, 1450)).toBe(false)
    expect(repeatStep(1000, 1400, 1520)).toBe(true)
  })
})
