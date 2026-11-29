// Renders long lists a page at a time: the first `step` entries right
// away, then another page whenever the sentinel element (placed after
// the list) comes within `margin` of the viewport. Libraries with
// hundreds of cards open and filter without drawing all of them.

import { useCallback, useEffect, useState } from 'react'

export const PROGRESSIVE_STEP = 120

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY
    if (o === 'auto' || o === 'scroll') return p
  }
  return null
}

/**
 * `resetKey` should change when the view changes (library, search,
 * sort, filters) so the list starts again from the top; edits to items
 * keep the current depth so the scroll position doesn't jump.
 */
export function useProgressiveList(total: number, resetKey: string, step = PROGRESSIVE_STEP, margin = '1500px') {
  const [limit, setLimit] = useState(step)
  const [key, setKey] = useState(resetKey)
  if (key !== resetKey) {
    setKey(resetKey)
    setLimit(step)
  }
  // A callback ref, so the observer follows the sentinel when the list
  // redraws it (layout or grouping switch, a dialog closing): watching a
  // node that left the page would stop the list from ever growing.
  const [node, setNode] = useState<HTMLDivElement | null>(null)
  const sentinelRef = useCallback((el: HTMLDivElement | null) => setNode(el), [])

  useEffect(() => {
    if (!node || limit >= total || typeof IntersectionObserver === 'undefined') return
    // Observe within the scrolling container so the margin counts there.
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setLimit((l) => l + step)
    }, { root: scrollParent(node), rootMargin: margin })
    io.observe(node)
    return () => io.disconnect()
  }, [node, limit, total, step, margin])

  return { limit, sentinelRef, hasMore: limit < total }
}

export type ProgressiveList = ReturnType<typeof useProgressiveList>

/**
 * Cuts grouped lists to `limit` entries in total, keeping group order and
 * dropping groups that would be empty. `total` keeps each group's full size
 * for its header count.
 */
export function limitGroups<T extends { list: unknown[] }>(groups: T[], limit: number): (T & { total: number })[] {
  const out: (T & { total: number })[] = []
  let left = limit
  for (const g of groups) {
    if (left <= 0) break
    out.push({ ...g, list: g.list.length <= left ? g.list : g.list.slice(0, left), total: g.list.length })
    left -= g.list.length
  }
  return out
}
