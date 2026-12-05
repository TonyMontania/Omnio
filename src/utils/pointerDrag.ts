// Dragging built on pointer events instead of HTML5 drag and drop.
// The Windows app's webview answers every drag that carries no files
// with "nothing can be dropped here", so HTML5 drags between parts of
// the page never land there. Pointer events behave the same in every
// host.

export type PointerDragOptions = {
  /** Pixels the pointer must travel before the drag starts, so a click stays a click. */
  threshold?: number
  /** Builds the element that follows the pointer while dragging. */
  ghost?: () => HTMLElement | null
  /** Called once the pointer has moved far enough. */
  onStart?: () => void
  /** Called on every move with the element under the pointer (the ghost excluded). */
  onMove?: (under: Element | null, x: number, y: number) => void
  /** Called on release with the element under the pointer. */
  onDrop?: (under: Element | null, x: number, y: number) => void
  /** Called when the drag ends without a drop: Escape, or the pointer was lost. */
  onCancel?: () => void
}

/** Starts watching a pointer press that may turn into a drag. Call it from onPointerDown. */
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
    // The release also fires a click on whatever is underneath; a drag
    // shouldn't open the card it started on.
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
