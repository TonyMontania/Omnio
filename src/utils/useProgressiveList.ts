// Renders long lists a page at a time: the first `step` entries right
// away, then another page whenever the sentinel element (placed after
// the list) comes within `margin` of the viewport. Libraries with
// hundreds of cards open and filter without drawing all of them.

import { useEffect, useRef, useState } from 'react'

export const PROGRESSIVE_STEP = 120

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
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = sentinelRef.current
    if (!el || limit >= total || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setLimit((l) => l + step)
    }, { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [limit, total, step, margin])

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
