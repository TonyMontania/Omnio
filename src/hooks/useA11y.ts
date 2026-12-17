import { useEffect } from 'react'

export const OVERLAYS = '.modal-overlay, .modal-backdrop, .panel-backdrop, .es-backdrop, .cmdk-backdrop, .lightbox-overlay, .folder-backdrop'
const CONTROLS = 'input:not([type=hidden]):not([type=file]), select, textarea'
export const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'

let seq = 0
const ensureId = (el: Element, prefix: string) => {
  if (!el.id) el.id = `${prefix}-${++seq}`
  return el.id
}

export function linkLabels(root: ParentNode): void {
  for (const label of Array.from(root.querySelectorAll('label:not([for])'))) {
    if (label.querySelector(CONTROLS)) continue
    let control: Element | null = null
    const next = label.nextElementSibling
    if (next?.matches(CONTROLS)) control = next
    else if (label.parentElement?.classList.contains('field-group') && label === label.parentElement.firstElementChild) {
      const found = Array.from(label.parentElement.querySelectorAll(CONTROLS)).filter((c) => !c.closest('label'))
      if (found.length === 1) control = found[0]
    }
    if (!control) continue
    ;(label as HTMLLabelElement).htmlFor = ensureId(control, 'field')
  }
}

const panelOf = (overlay: Element): HTMLElement =>
  ((overlay.matches('[role=dialog]') ? overlay : overlay.querySelector(':scope > [role=dialog], :scope > *')) ?? overlay) as HTMLElement

function markDialog(overlay: Element): void {
  const panel = panelOf(overlay)
  if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog')
  if (!panel.hasAttribute('aria-modal')) panel.setAttribute('aria-modal', 'true')
  if (!panel.hasAttribute('aria-label') && !panel.hasAttribute('aria-labelledby')) {
    const heading = panel.querySelector('h1, h2, h3, .modal-title, .modal-brand')
    if (heading) panel.setAttribute('aria-labelledby', ensureId(heading, 'dialog-title'))
  }
}

export const visible = (el: HTMLElement) => el.offsetParent !== null || el.getClientRects().length > 0

export function useA11y(): void {
  useEffect(() => {
    const open = new Map<Element, Element | null>()
    let frame = 0
    let lastOutside: Element | null = document.activeElement
    const onFocusIn = (e: FocusEvent) => {
      const el = e.target as Element
      if (el instanceof Element && !el.closest(OVERLAYS)) lastOutside = el
    }
    document.addEventListener('focusin', onFocusIn, true)

    const sweep = () => {
      frame = 0
      linkLabels(document)
      const now = new Set(Array.from(document.querySelectorAll(OVERLAYS)))
      for (const overlay of now) {
        if (open.has(overlay)) continue
        open.set(overlay, overlay.contains(document.activeElement) ? lastOutside : document.activeElement)
        markDialog(overlay)
        const panel = panelOf(overlay)
        if (!panel.contains(document.activeElement)) {
          if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1')
          panel.focus({ preventScroll: true })
        }
      }
      for (const [overlay, before] of open) {
        if (now.has(overlay)) continue
        open.delete(overlay)
        const lost = !document.activeElement || document.activeElement === document.body
        if (lost && before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true })
      }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sweep) }

    const observer = new MutationObserver(schedule)
    observer.observe(document.body, { childList: true, subtree: true })
    schedule()

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || open.size === 0) return
      const top = Array.from(open.keys()).filter((o) => o.isConnected).pop()
      if (!top) return
      const items = Array.from(top.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(visible)
      if (items.length === 0) { e.preventDefault(); return }
      const first = items[0], last = items[items.length - 1]
      const at = document.activeElement
      if (!top.contains(at)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return }
      if (e.shiftKey && (at === first || at === panelOf(top))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey, true)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('focusin', onFocusIn, true)
    }
  }, [])
}
