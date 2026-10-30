import { useEffect, useRef, useState } from 'react'
import { isTauriHost } from '../utils/ipc-shim'
import { isPhoneApp } from '../sync/syncWithPc'

export interface SyncServerInfo {
  running: boolean
  port: number
  addresses: string[]
  name: string
  error?: string | null
}

/**
 * The PC side of phone sync: runs the local-network server while
 * `enabled` is on, and calls `onApplied` when the phone has written a
 * merged library, so the window can reload it.
 */
export function useSyncServer(loaded: boolean, server: { enabled: boolean; code: string } | undefined, onApplied: () => void): SyncServerInfo | null {
  const [info, setInfo] = useState<SyncServerInfo | null>(null)
  const available = isTauriHost() && !isPhoneApp()
  const enabled = !!server?.enabled && !!server.code
  const code = server?.code ?? ''

  useEffect(() => {
    if (!available || !loaded) return
    let cancelled = false
    void window.ipcRenderer.invoke('sync:server-set', enabled, code).then((res) => {
      if (!cancelled) setInfo(res as SyncServerInfo)
    })
    return () => { cancelled = true }
  }, [available, loaded, enabled, code])

  const onAppliedRef = useRef(onApplied)
  onAppliedRef.current = onApplied
  useEffect(() => {
    if (!available) return
    const listener = () => onAppliedRef.current()
    window.ipcRenderer.on('sync:applied', listener)
    return () => window.ipcRenderer.off('sync:applied', listener)
  }, [available])

  return info
}
