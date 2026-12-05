import { useEffect, useRef } from 'react'
import { matchAction } from '../utils/keyboardActions'

/** Runs an action; returning false leaves the key press to the page. */
type ShortcutHandler = () => boolean | void

// Actions allowed while typing in a field; the rest would fight the
// field's own keys (a rebound Ctrl+Z, for example).
const OK_IN_FIELD = new Set(['focus-search', 'open-global-search', 'lock', 'custom-css'])

/**
 * App-wide keyboard shortcuts, matched against the user's bindings
 * (Settings → Keyboard shortcuts). `handlers` maps action ids from
 * KEYBOARD_ACTIONS to what they do; the latest handlers are always used.
 */
export function useKeyboardShortcuts(overrides: Record<string, string> | undefined, handlers: Record<string, ShortcutHandler>) {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const action = matchAction(e, overrides)
      if (!action) return
      const inField = (e.target as HTMLElement | null)?.matches?.('input, textarea, [contenteditable="true"]')
      if (inField && !OK_IN_FIELD.has(action)) return
      const run = handlersRef.current[action]
      if (run && run() !== false) e.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [overrides])
}
