import { useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from 'react'
import type { AnyItem } from '../types'
import type { Settings } from '../app/settings'
import { isTauriHost } from '../utils/ipc-shim'
import { applyPrices, dropMessages, dueForPriceCheck, lookupPrices } from '../utils/priceWatch'

interface Options {
  loaded: boolean
  items: AnyItem[]
  settings: Settings
  setItems: Dispatch<SetStateAction<AnyItem[]>>
  skipHistoryRef: MutableRefObject<boolean>
}

/**
 * Desktop only: once a day per game, looks up the best current price of
 * the games on the wishlist and notifies the ones that got cheaper (unless
 * turned off in Settings → Behavior). The updates don't become undo steps.
 */
export function usePriceWatch({ loaded, items, settings, setItems, skipHistoryRef }: Options) {
  const itemsRef = useRef(items)
  itemsRef.current = items
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  useEffect(() => {
    if (!loaded || !isTauriHost()) return
    let cancelled = false
    let running = false
    const run = async () => {
      if (running) return
      const due = dueForPriceCheck(itemsRef.current)
      if (due.length === 0) return
      running = true
      try {
        const s = settingsRef.current
        const results = await lookupPrices(due, { itadApiKey: s.itadApiKey, priceCountry: s.priceCountry })
        if (cancelled) return
        const { patches, drops } = applyPrices(due, results)
        if (s.notifyPriceDrops !== false) for (const m of dropMessages(drops)) void window.ipcRenderer.invoke('notify:desktop', m.title, m.body)
        if (patches.length === 0) return
        const byId = new Map(patches.map((p) => [p.id, p.patch]))
        skipHistoryRef.current = true
        setItems((prev) => prev.map((i) => (byId.has(i.id) ? { ...i, ...byId.get(i.id) } as AnyItem : i)))
      } catch (err) {
        console.warn('[prices] check failed', err)
      } finally {
        running = false
      }
    }
    // A minute after opening, so startup stays quiet; then every hour picks up what's due.
    const first = window.setTimeout(() => void run(), 60_000)
    const timer = window.setInterval(() => void run(), 3600_000)
    return () => { cancelled = true; window.clearTimeout(first); window.clearInterval(timer) }
    // setItems / skipHistoryRef are stable; the refs carry the latest values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded])
}
