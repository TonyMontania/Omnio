// Controller support. With a gamepad connected, the d-pad or left stick
// moves the focus around the screen, A presses what's focused, B goes
// back (like Esc), X opens a card's menu, LB / RB switch library, Y opens
// search, Start goes Home and the right stick scrolls. Nothing runs while no pad is
// connected.

import { useEffect, useRef } from 'react'
import { FOCUSABLE, OVERLAYS, visible } from './useA11y'
import { pickNext, repeatStep, type Direction } from '../utils/spatialNav'

// Standard mapping (Xbox names): A, B, X, Y, LB, RB, LT, RT, View, Menu, LS, RS, up, down, left, right.
const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15
const STICK = 0.55
const SCROLL_DEAD = 0.2
const TARGETS = `${FOCUSABLE}, .item-card`

interface Handlers {
  onSearch: () => void
  onHome: () => void
  /** First press of a session: tells the user the pad works. */
  onFirstUse?: () => void
}

/** Where focus can move: the topmost open dialog, or the whole window. */
function scope(): ParentNode {
  const overlays = Array.from(document.querySelectorAll(OVERLAYS))
  return overlays[overlays.length - 1] ?? document
}

function candidates(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TARGETS)).filter((el) => {
    if (!visible(el) || el.closest('[inert], [aria-hidden="true"]')) return false
    // A card's own small buttons are reached through its menu (X), not one by one.
    if (!el.matches('.item-card') && el.closest('.item-card')) return false
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  })
}

function focus(el: HTMLElement) {
  document.body.classList.add('gamepad-nav')
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

function move(dir: Direction) {
  const root = scope()
  const list = candidates(root)
  if (list.length === 0) return
  const at = document.activeElement as HTMLElement | null
  if (!at || at === document.body || !list.includes(at)) {
    // Start inside the page's content when there is some, else at the first thing.
    const main = list.find((el) => el.closest('main')) ?? list[0]
    focus(main)
    return
  }
  const from = at.getBoundingClientRect()
  const others = list.filter((el) => el !== at)
  const i = pickNext(from, others.map((el) => el.getBoundingClientRect()), dir)
  if (i >= 0) focus(others[i])
}

function press(key: string) {
  const target = (document.activeElement as HTMLElement | null) ?? document.body
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

/** The right-click menu of what's focused, opened at its middle. */
function openMenu() {
  const el = document.activeElement as HTMLElement | null
  if (!el || el === document.body) return
  const r = el.getBoundingClientRect()
  el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }))
}

function activate() {
  const el = document.activeElement as HTMLElement | null
  if (!el || el === document.body) { move('down'); return }
  if (el.matches('input[type=text], input[type=search], input:not([type]), textarea, select')) return
  el.click()
}

/** Next or previous library in the side bar. */
function cycleLibrary(step: 1 | -1) {
  const libs = Array.from(document.querySelectorAll<HTMLElement>('[data-drop-library]')).filter(visible)
  if (libs.length === 0) return
  const current = libs.findIndex((b) => b.classList.contains('active'))
  const next = libs[(current + step + libs.length) % libs.length]
  next.click()
}

function scrollBy(dy: number) {
  let el = document.activeElement as HTMLElement | null
  while (el && el !== document.body) {
    const s = getComputedStyle(el)
    if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight) break
    el = el.parentElement
  }
  const target = el && el !== document.body ? el : document.querySelector<HTMLElement>('.content-scroll, main') ?? document.scrollingElement as HTMLElement
  target?.scrollBy({ top: dy })
}

export function useGamepad(enabled: boolean, handlers: Handlers): void {
  const ref = useRef(handlers)
  ref.current = handlers

  useEffect(() => {
    if (!enabled || typeof navigator.getGamepads !== 'function') return
    let frame = 0
    let used = false
    const prev: boolean[] = []
    const held: Record<Direction, number | null> = { up: null, down: null, left: null, right: null }
    const fired: Record<Direction, number> = { up: 0, down: 0, left: 0, right: 0 }

    const stopNav = () => document.body.classList.remove('gamepad-nav')
    window.addEventListener('mousedown', stopNav, true)

    const tick = () => {
      frame = 0
      const pads = Array.from(navigator.getGamepads()).filter((p): p is Gamepad => !!p && p.connected)
      if (pads.length === 0) return
      const pad = pads[0]
      const now = performance.now()
      const down = (i: number) => !!pad.buttons[i]?.pressed
      const pressed = (i: number) => down(i) && !prev[i]
      const [lx = 0, ly = 0, , ry = 0] = pad.axes

      const anyPress = pad.buttons.some((b, i) => b.pressed && !prev[i])
      if (anyPress && !used) { used = true; ref.current.onFirstUse?.() }

      const want: Record<Direction, boolean> = {
        up: down(UP) || ly < -STICK,
        down: down(DOWN) || ly > STICK,
        left: down(LEFT) || lx < -STICK,
        right: down(RIGHT) || lx > STICK,
      }
      for (const dir of Object.keys(want) as Direction[]) {
        if (!want[dir]) { held[dir] = null; continue }
        if (held[dir] === null) held[dir] = now
        if (repeatStep(held[dir], fired[dir], now)) { fired[dir] = now; move(dir) }
      }

      if (pressed(A)) activate()
      if (pressed(B)) press('Escape')
      if (pressed(X)) openMenu()
      if (pressed(LB)) cycleLibrary(-1)
      if (pressed(RB)) cycleLibrary(1)
      if (pressed(Y)) ref.current.onSearch()
      if (pressed(START)) ref.current.onHome()
      if (Math.abs(ry) > SCROLL_DEAD) scrollBy(ry * 22)

      pad.buttons.forEach((b, i) => { prev[i] = b.pressed })
      frame = requestAnimationFrame(tick)
    }
    const start = () => { if (!frame) frame = requestAnimationFrame(tick) }

    window.addEventListener('gamepadconnected', start)
    // A pad connected before the app opened shows up on its first press.
    start()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('gamepadconnected', start)
      window.removeEventListener('mousedown', stopNav, true)
      stopNav()
    }
  }, [enabled])
}
