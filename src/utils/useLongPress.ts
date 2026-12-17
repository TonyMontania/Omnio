import { useRef } from 'react'

export interface LongPressHandlers {
  onTouchStart: (e: React.TouchEvent) => void
  onTouchMove: (e: React.TouchEvent) => void
  onTouchEnd: (e: React.TouchEvent) => void
  onTouchCancel: (e: React.TouchEvent) => void
}

export function useLongPress(
  onLongPress: (x: number, y: number) => void,
  opts: { delayMs?: number; moveTolerancePx?: number } = {},
): LongPressHandlers {
  const { delayMs = 500, moveTolerancePx = 10 } = opts
  const timer = useRef<number | null>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)

  const clear = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }

  return {
    onTouchStart: (e) => {
      if (e.touches.length !== 1) return
      const t = e.touches[0]
      start.current = { x: t.clientX, y: t.clientY }
      fired.current = false
      clear()
      timer.current = window.setTimeout(() => {
        fired.current = true
        onLongPress(t.clientX, t.clientY)
      }, delayMs)
    },
    onTouchMove: (e) => {
      if (!start.current || !timer.current) return
      const t = e.touches[0]
      const dx = t.clientX - start.current.x
      const dy = t.clientY - start.current.y
      if (Math.hypot(dx, dy) > moveTolerancePx) clear()
    },
    onTouchEnd: (e) => {
      clear()
      if (fired.current) {
        e.preventDefault()
        e.stopPropagation()
        fired.current = false
      }
      start.current = null
    },
    onTouchCancel: () => {
      clear()
      start.current = null
      fired.current = false
    },
  }
}
