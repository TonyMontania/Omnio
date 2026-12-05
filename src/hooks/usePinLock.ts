import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PinLock } from '../utils/pinLock'

const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const

/**
 * Whether Omnio is locked behind its PIN: locked when the library first
 * loads with a PIN set, and again after `afterMinutes` without use.
 * Checking by timestamp means a computer waking from sleep locks too.
 */
export function usePinLock(pin: PinLock | undefined, afterMinutes: number | undefined, loaded: boolean) {
  const [locked, setLocked] = useState(false)
  const checkedAtLoad = useRef(false)
  const lastActive = useRef(Date.now())

  // Before paint, so the library never shows for a frame first.
  useLayoutEffect(() => {
    if (!loaded || checkedAtLoad.current) return
    checkedAtLoad.current = true
    if (pin) setLocked(true)
  }, [loaded, pin])

  // Turning the PIN off unlocks.
  useEffect(() => { if (!pin) setLocked(false) }, [pin])

  useEffect(() => {
    if (!pin || !afterMinutes || locked) return
    lastActive.current = Date.now()
    const mark = () => { lastActive.current = Date.now() }
    for (const e of ACTIVITY) window.addEventListener(e, mark, { passive: true })
    const timer = window.setInterval(() => {
      if (Date.now() - lastActive.current >= afterMinutes * 60_000) setLocked(true)
    }, 15_000)
    return () => {
      for (const e of ACTIVITY) window.removeEventListener(e, mark)
      window.clearInterval(timer)
    }
  }, [pin, afterMinutes, locked])

  const lock = useCallback(() => { if (pin) setLocked(true) }, [pin])
  const unlock = useCallback(() => setLocked(false), [])
  return { locked, lock, unlock }
}
