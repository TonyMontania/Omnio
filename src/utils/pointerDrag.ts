export type PointerDragOptions = {
  threshold?: number
  ghost?: () => HTMLElement | null
  onStart?: () => void
  onMove?: (under: Element | null, x: number, y: number) => void
  onDrop?: (under: Element | null, x: number, y: number) => void
  onCancel?: () => void
}

export function startPointerDrag(e: { button: number; pointerId: number; clientX: number; clientY: number }, opts: PointerDragOptions): void {
  if (e.button !== 0) return
  const threshold = opts.threshold ?? 6
  const startX = e.clientX
  const startY = e.clientY
  let started = false
  let ghost: HTMLElement | null = null
  let offsetX = 0
  let offsetY = 0

  const place = (x: number, y: number) => {
    if (ghost) ghost.style.transform = `translate(${x - offsetX}px, ${y - offsetY}px)`
  }

  const begin = (x: number, y: number) => {
    started = true
    document.body.classList.add('pointer-dragging')
    ghost = opts.ghost?.() ?? null
    if (ghost) {
      ghost.classList.add('drag-ghost')
      ;(document.querySelector('.app') ?? document.body).appendChild(ghost)
      offsetX = ghost.offsetWidth / 2
      offsetY = ghost.offsetHeight / 2
      place(x, y)
    }
    opts.onStart?.()
  }

  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return
    if (!started) {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < threshold) return
      begin(ev.clientX, ev.clientY)
    }
    ev.preventDefault()
    place(ev.clientX, ev.clientY)
    opts.onMove?.(document.elementFromPoint(ev.clientX, ev.clientY), ev.clientX, ev.clientY)
  }

  const cleanup = () => {
    window.removeEventListener('pointermove', move, true)
    window.removeEventListener('pointerup', up, true)
    window.removeEventListener('pointercancel', cancel, true)
    window.removeEventListener('keydown', esc, true)
    ghost?.remove()
    document.body.classList.remove('pointer-dragging')
  }

  const up = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return
    cleanup()
    if (!started) return
    const swallow = (c: MouseEvent) => { c.stopPropagation(); c.preventDefault() }
    window.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', swallow, true), 0)
    opts.onDrop?.(document.elementFromPoint(ev.clientX, ev.clientY), ev.clientX, ev.clientY)
  }

  const cancel = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return
    cleanup()
    if (started) opts.onCancel?.()
  }

  const esc = (ev: KeyboardEvent) => {
    if (ev.key !== 'Escape') return
    ev.stopPropagation()
    cleanup()
    if (started) opts.onCancel?.()
  }

  window.addEventListener('pointermove', move, true)
  window.addEventListener('pointerup', up, true)
  window.addEventListener('pointercancel', cancel, true)
  window.addEventListener('keydown', esc, true)
}
