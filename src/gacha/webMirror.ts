import { useEffect, useState } from 'react'
import { convertFileSrc, isTauriHost } from '../utils/ipc-shim'

const isWeb = (u?: string): u is string => !!u && /^https?:\/\//i.test(u)

export function keptFileUrl(rel: string): string | undefined {
  const base = convertFileSrc('', 'omnio-web')
  if (!base) return undefined
  return base.replace(/\/*$/, '/') + rel.split('/').map(encodeURIComponent).join('/')
}

export async function keepOffline(urls: (string | undefined)[], download: boolean): Promise<Map<string, string>> {
  const list = [...new Set(urls.filter(isWeb))]
  const out = new Map<string, string>()
  if (!isTauriHost() || list.length === 0) return out
  try {
    const kept = await window.ipcRenderer.invoke('gacha:mirror', list, download) as Record<string, string>
    for (const [url, rel] of Object.entries(kept ?? {})) {
      const local = keptFileUrl(rel)
      if (local) out.set(url, local)
    }
  } catch {}
  return out
}

export const swapKept = (kept: Map<string, string>) => (u?: string) => (u ? kept.get(u) ?? u : u)

export async function loadKeptPage<T>(key: string): Promise<T | null> {
  if (!isTauriHost()) return null
  try {
    return (await window.ipcRenderer.invoke('gacha:offline-load', key)) as T | null
  } catch {
    return null
  }
}

export async function keepPage(key: string, data: unknown): Promise<void> {
  if (!isTauriHost()) return
  try { await window.ipcRenderer.invoke('gacha:offline-save', key, data) } catch {}
}

export function useKeptUrls(urls: (string | undefined)[]): (u?: string) => string | undefined {
  const key = [...new Set(urls.filter(isWeb))].sort().join('\n')
  const [kept, setKept] = useState<Map<string, string>>(() => new Map())
  useEffect(() => {
    if (!key) return
    let live = true
    const list = key.split('\n')
    void (async () => {
      const now = await keepOffline(list, false)
      if (live && now.size) setKept(now)
      if (now.size === list.length) return
      const all = await keepOffline(list, true)
      if (live) setKept(all)
    })()
    return () => { live = false }
  }, [key])
  return swapKept(kept)
}
