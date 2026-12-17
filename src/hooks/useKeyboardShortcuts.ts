import { useEffect, useRef } from 'react'
import { matchAction } from '../utils/keyboardActions'

type ShortcutHandler = () => boolean | void

const OK_IN_FIELD = new Set(['focus-search', 'open-global-search', 'lock', 'custom-css'])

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
