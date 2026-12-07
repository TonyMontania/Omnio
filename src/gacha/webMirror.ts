// Offline copies of the gacha pages' web files (handlers/web_mirror.rs).
// A web address is swapped for its kept copy when there's one; pages that
// are built from the web (a character's gallery) are kept too, so they
// open without a connection. Outside the desktop app nothing is kept and
// the web addresses are used as they are.

import { useEffect, useState } from 'react'
import { convertFileSrc, isTauriHost } from '../utils/ipc-shim'

const isWeb = (u?: string): u is string => !!u && /^https?:\/\//i.test(u)

/** The address the app serves a kept copy at, its folders kept so relative names resolve. */
export function keptFileUrl(rel: string): string | undefined {
  const base = convertFileSrc('', 'omnio-web')
  if (!base) return undefined
  return base.replace(/\/*$/, '/') + rel.split('/').map(encodeURIComponent).join('/')
}

/**
 * Kept copies of these addresses, by address. With `download`, the
 * missing ones are fetched first (an atlas brings its textures).
 */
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
  } catch { /* offline copies are a bonus: the web addresses still work */ }
  return out
}

/** Swaps each kept address in `value` for its copy. */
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
  try { await window.ipcRenderer.invoke('gacha:offline-save', key, data) } catch { /* kept next time */ }
}

/**
 * These addresses with their kept copies swapped in: the ones already kept
 * at once, the rest saved in the background and swapped as they land.
 */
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
