import { useEffect, useRef, useState } from 'react'
import type { AnyItem } from '../types'
import { isTauriHost } from '../utils/ipc-shim'
import { presenceActivity, type PresenceMode } from '../utils/discordPresence'

export const OMNIO_DISCORD_APP_ID = ''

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
  const [retry, setRetry] = useState(0)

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

  useEffect(() => () => { if (available && last.current) void window.ipcRenderer.invoke('discord:disconnect').catch(() => {}) }, [available])
}
