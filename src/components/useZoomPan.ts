// Zoom and pan for a viewer: the wheel zooms around the pointer, dragging
// moves the zoomed picture, and the view never leaves the frame's edges.
// The frame is the element given `frame` as its ref; what's inside it grows to
// `scale` times its size and sits `x`, `y` from the frame's corner.

import { useCallback, useEffect, useRef, useState } from 'react'

export interface Zoom { scale: number; x: number; y: number }

const NONE: Zoom = { scale: 1, x: 0, y: 0 }
/** How far the pointer moves before a press is a drag, not a click. */
const DRAG = 4

export function useZoomPan(max = 6) {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const frame = useRef<HTMLElement | null>(null)
  frame.current = el
  const [zoom, setZoom] = useState<Zoom>(NONE)
  const press = useRef<{ px: number; py: number; x: number; y: number; dragged: boolean } | null>(null)
  const dragged = useRef(false)

  const fit = useCallback((scale: number, x: number, y: number): Zoom => {
    const r = frame.current?.getBoundingClientRect()
    if (!r || scale <= 1) return NONE
    return { scale, x: Math.min(0, Math.max(r.width - scale * r.width, x)), y: Math.min(0, Math.max(r.height - scale * r.height, y)) }
  }, [])

  /** Zooms by `factor`, keeping the point at `cx`, `cy` (from the frame's corner) where it is. */
  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    setZoom((z) => {
      const r = frame.current?.getBoundingClientRect()
      if (!r) return z
      const scale = Math.min(max, Math.max(1, z.scale * factor))
      if (scale === z.scale) return z
      const x = cx ?? r.width / 2
      const y = cy ?? r.height / 2
      return fit(scale, x - (scale * (x - z.x)) / z.scale, y - (scale * (y - z.y)) / z.scale)
    })
  }, [fit, max])

  const reset = useCallback(() => setZoom(NONE), [])

  // The wheel has to be caught before the page scrolls, so not through React.
  useEffect(() => {
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [el, zoomAt])

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      dragged.current = false
      if (e.button !== 0 || zoom.scale <= 1) return
      press.current = { px: e.clientX, py: e.clientY, x: zoom.x, y: zoom.y, dragged: false }
    },
    onPointerMove: (e: React.PointerEvent) => {
      const p = press.current
      if (!p) return
      const dx = e.clientX - p.px
      const dy = e.clientY - p.py
      if (!p.dragged && Math.hypot(dx, dy) < DRAG) return
      if (!p.dragged) { p.dragged = true; (e.currentTarget as Element).setPointerCapture(e.pointerId) }
      setZoom((z) => fit(z.scale, p.x + dx, p.y + dy))
    },
    onPointerUp: () => {
      dragged.current = press.current?.dragged ?? false
      press.current = null
    },
  }

  return {
    frame: setEl,
    zoom,
    zoomAt,
    reset,
    handlers,
    /** Whether the last press moved the picture: its click isn't one. */
    wasDrag: () => dragged.current,
    zoomed: zoom.scale > 1,
  }
}
