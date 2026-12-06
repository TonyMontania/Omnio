// Keeps Discord's Rich Presence in step with what's going on in Omnio
// (see utils/discordPresence.ts for what is shown). Desktop only; talks
// to the Discord app on this computer, nothing goes online from here.

import { useEffect, useRef, useState } from 'react'
import type { AnyItem } from '../types'
import { isTauriHost } from '../utils/ipc-shim'
import { presenceActivity, type PresenceMode } from '../utils/discordPresence'

/** Omnio's own Discord application. A different one can be set in Settings. */
export const OMNIO_DISCORD_APP_ID = ''

// Discord takes about one update every 4 seconds; changes are gathered up.
const DEBOUNCE_MS = 1500
const RETRY_MS = 30_000

interface Options {
  mode: PresenceMode
  appId?: string
  items: AnyItem[]
  viewing: AnyItem | null
  library: string | null
}

export function useDiscordPresence({ mode, appId, items, viewing, library }: Options): void {
  const available = isTauriHost() && !/Android/i.test(navigator.userAgent)
  const clientId = appId?.trim() || OMNIO_DISCORD_APP_ID
  const openedAt = useRef(Date.now())
  const [running, setRunning] = useState<{ id: string; since: number } | null>(null)
  const last = useRef('')
  // Bumped to try again a while after Discord couldn't be reached (it may open later).
  const [retry, setRetry] = useState(0)

  // Linked games starting and stopping (hooks/usePlaytimeWatcher.ts counts their time).
  useEffect(() => {
    if (!available) return
    const onRunning = (_: unknown, p: { id: string; running: boolean }) => {
      setRunning((cur) => (p.running ? { id: p.id, since: Date.now() } : cur?.id === p.id ? null : cur))
    }
    window.ipcRenderer.on('playtime:running', onRunning)
    return () => window.ipcRenderer.off('playtime:running', onRunning)
  }, [available])

  const runningItem = running ? items.find((i) => i.id === running.id) : undefined
  const activity = presenceActivity({
    mode,
    running: runningItem && running ? { item: runningItem, since: running.since } : null,
    viewing,
    library,
    openedAt: openedAt.current,
  })
  const wanted = mode === 'off' || !clientId ? '' : JSON.stringify(activity)

  useEffect(() => {
    if (!available) return
    if (!wanted) {
      if (last.current) void window.ipcRenderer.invoke('discord:disconnect').catch(() => {})
      last.current = ''
      return
    }
    if (wanted === last.current) return
    const timer = setTimeout(() => {
      last.current = wanted
      window.ipcRenderer.invoke('discord:set-activity', clientId, JSON.parse(wanted))
        .catch(() => {
          last.current = ''
          setTimeout(() => setRetry((n) => n + 1), RETRY_MS)
        })
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [available, wanted, clientId, retry])

  // Clear the profile when Omnio closes or the hook goes away.
  useEffect(() => () => { if (available && last.current) void window.ipcRenderer.invoke('discord:disconnect').catch(() => {}) }, [available])
}
