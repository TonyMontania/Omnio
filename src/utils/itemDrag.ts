// Dragging a title card: onto another card to reorder (when the list is
// in custom order) or onto a library in the sidebar to move it there.

import type { PointerEvent as ReactPointerEvent } from 'react'
import { startPointerDrag } from './pointerDrag'

type LibraryDrop = (itemId: string, categoryId: string) => void
let libraryDrop: LibraryDrop | null = null

/** The sidebar registers what a drop on one of its libraries does. */
export function setLibraryDropHandler(fn: LibraryDrop | null): void {
  libraryDrop = fn
}

const MARK = 'data-drop-over'

function mark(el: Element | null, prev: Element | null): Element | null {
  if (el === prev) return prev
  prev?.removeAttribute(MARK)
  el?.setAttribute(MARK, '')
  return el
}

function ghostFor(card: HTMLElement): HTMLElement {
  const g = document.createElement('div')
  g.className = 'item-drag-ghost'
  const img = card.querySelector('img')
  if (img?.src) {
    const copy = document.createElement('img')
    copy.src = img.src
    copy.alt = ''
    g.appendChild(copy)
  }
  const title = document.createElement('span')
  title.textContent = card.getAttribute('data-item-title') ?? ''
  g.appendChild(title)
  return g
}

export type ItemDragOptions = {
  id: string
  /** Whether dropping on another card reorders. */
  reorder: boolean
  onStart?: (id: string) => void
  onDropOnItem?: (targetId: string) => void
}

/** onPointerDown for a title card. Touch is left to scrolling and the long press. */
export function itemPointerDown(e: ReactPointerEvent<HTMLElement>, opts: ItemDragOptions): void {
  if (e.pointerType === 'touch') return
  if ((e.target as Element).closest('button, a, input, select, textarea')) return
  const card = e.currentTarget
  let over: Element | null = null

  const target = (under: Element | null): Element | null => {
    const lib = libraryDrop ? under?.closest('[data-drop-library]') : null
    if (lib) return lib
    if (!opts.reorder) return null
    const other = under?.closest('[data-item-id]')
    return other && other.getAttribute('data-item-id') !== opts.id ? other : null
  }

  startPointerDrag(e, {
    ghost: () => ghostFor(card),
    onStart: () => {
      card.setAttribute('data-drag-source', '')
      opts.onStart?.(opts.id)
    },
    onMove: (under) => { over = mark(target(under), over) },
    onDrop: (under) => {
      card.removeAttribute('data-drag-source')
      mark(null, over)
      const el = target(under)
      const lib = el?.getAttribute('data-drop-library')
      if (lib) libraryDrop?.(opts.id, lib)
      else {
        const other = el?.getAttribute('data-item-id')
        if (other) opts.onDropOnItem?.(other)
      }
    },
    onCancel: () => {
      card.removeAttribute('data-drag-source')
      mark(null, over)
    },
  })
}
