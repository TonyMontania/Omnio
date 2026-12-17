import { useCallback, useEffect, useState } from 'react'

export const PROGRESSIVE_STEP = 120

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY
    if (o === 'auto' || o === 'scroll') return p
  }
  return null
}

export function useProgressiveList(total: number, resetKey: string, step = PROGRESSIVE_STEP, margin = '1500px') {
  const [limit, setLimit] = useState(step)
  const [key, setKey] = useState(resetKey)
  if (key !== resetKey) {
    setKey(resetKey)
    setLimit(step)
  }
  const [node, setNode] = useState<HTMLDivElement | null>(null)
  const sentinelRef = useCallback((el: HTMLDivElement | null) => setNode(el), [])

  useEffect(() => {
    if (!node || limit >= total || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setLimit((l) => l + step)
    }, { root: scrollParent(node), rootMargin: margin })
    io.observe(node)
    return () => io.disconnect()
  }, [node, limit, total, step, margin])

  return { limit, sentinelRef, hasMore: limit < total }
}

export type ProgressiveList = ReturnType<typeof useProgressiveList>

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
