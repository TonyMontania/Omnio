import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { t } from '../i18n'

/** Moves one entry of a list to another position. */
export function arrayMove<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice()
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/**
 * Drag a row by its handle to reorder a list. Built on pointer events
 * rather than HTML5 drag and drop, which the Windows app's native file
 * drop catches, so it works the same with a mouse, a finger or a pen.
 * The handle also takes ↑ / ↓ from the keyboard.
 *
 * Put `listRef` on the list, `rowProps(i)` on each row (its direct
 * children) and `handleProps(i)` on the grip inside the row.
 */
export function useSortable(count: number, onMove: (from: number, to: number) => void) {
  const listRef = useRef<HTMLElement | null>(null)
  const [drag, setDrag] = useState<{ from: number; to: number; dy: number } | null>(null)

  const rows = () => Array.from(listRef.current?.children ?? []).filter((el) => el.hasAttribute('data-sort-row')) as HTMLElement[]

  const onPointerDown = (i: number) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || count < 2) return
    e.preventDefault()
    const handle = e.currentTarget
    handle.setPointerCapture(e.pointerId)
    const rects = rows().map((r) => r.getBoundingClientRect())
    const startY = e.clientY
    let to = i
    setDrag({ from: i, to: i, dy: 0 })

    const move = (ev: globalThis.PointerEvent) => {
      const y = ev.clientY
      to = rects.filter((r, k) => k !== i && r.top + r.height / 2 < y).length
      setDrag({ from: i, to, dy: y - startY })
    }
    const finish = (commit: boolean) => {
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', up)
      handle.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', esc, true)
      setDrag(null)
      if (commit && to !== i) onMove(i, to)
    }
    const up = () => finish(true)
    const cancel = () => finish(false)
    const esc = (ev: globalThis.KeyboardEvent) => { if (ev.key === 'Escape') { ev.stopPropagation(); finish(false) } }
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', up)
    handle.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', esc, true)
  }

  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLElement>) => {
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1
    if (to < 0 || to >= count) return
    e.preventDefault()
    onMove(i, to)
    // Keep the grip of the moved row focused.
    const handle = e.currentTarget
    requestAnimationFrame(() => {
      const target = rows()[to]?.querySelector('[data-sort-handle]') as HTMLElement | null
      ;(target ?? handle).focus()
    })
  }

  const rowProps = (i: number) => {
    let mark: string | undefined
    if (drag) {
      if (i === drag.from) mark = 'source'
      else if (i === drag.to) mark = drag.to > drag.from ? 'after' : 'before'
    }
    return {
      'data-sort-row': '',
      'data-sorting': mark,
      style: drag && i === drag.from ? { transform: `translateY(${drag.dy}px)` } : undefined,
    }
  }

  const handleProps = (i: number) => ({
    type: 'button' as const,
    className: 'sort-handle',
    'data-sort-handle': '',
    'aria-label': t('Drag to reorder, or use the arrow keys'),
    title: t('Drag to reorder'),
    onPointerDown: onPointerDown(i),
    onKeyDown: onKeyDown(i),
  })

  return { listRef, rowProps, handleProps, dragging: drag !== null }
}
