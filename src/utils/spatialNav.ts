// Moving focus by direction, as a controller's d-pad does: from the
// focused element's box, the nearest box that lies that way wins, with
// boxes in line counting as closer than ones off to the side.

export type Direction = 'up' | 'down' | 'left' | 'right'
export interface Box { left: number; top: number; right: number; bottom: number }

const SLACK = 2

/** The index of the box to move to, or -1 when nothing lies that way. */
export function pickNext(from: Box, boxes: Box[], dir: Direction): number {
  const cx = (from.left + from.right) / 2
  const cy = (from.top + from.bottom) / 2
  let best = -1
  let bestScore = Infinity
  boxes.forEach((b, i) => {
    let gap: number
    let side: number
    if (dir === 'down' || dir === 'up') {
      gap = dir === 'down' ? b.top - from.bottom : from.top - b.bottom
      // Boxes that only overlap partly (a taller neighbour) still count when their centre is past ours.
      if (gap < -SLACK) {
        const mid = (b.top + b.bottom) / 2
        if (dir === 'down' ? mid <= cy + SLACK : mid >= cy - SLACK) return
        gap = 0
      }
      side = b.right < from.left ? from.left - b.right : b.left > from.right ? b.left - from.right : 0
    } else {
      gap = dir === 'right' ? b.left - from.right : from.left - b.right
      if (gap < -SLACK) {
        const mid = (b.left + b.right) / 2
        if (dir === 'right' ? mid <= cx + SLACK : mid >= cx - SLACK) return
        gap = 0
      }
      side = b.bottom < from.top ? from.top - b.bottom : b.top > from.bottom ? b.top - from.bottom : 0
    }
    const score = Math.max(0, gap) + side * 3
    if (score < bestScore) { bestScore = score; best = i }
  })
  return best
}

/**
 * Repeats a held direction the way a key does: once on press, again
 * after a pause, then steadily. Returns whether to move this frame.
 */
export function repeatStep(heldSince: number | null, lastFire: number, now: number, delay = 380, every = 110): boolean {
  if (heldSince === null) return false
  if (lastFire < heldSince) return true
  if (now - heldSince < delay) return false
  return now - lastFire >= every
}
