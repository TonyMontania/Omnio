import { CHANNEL_ARG_NAMES, tauriCommandFor } from './ipc-tauri-map'

export function isTauriHost(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

let tauriAssetsRoot: string | null = null

export function getTauriAssetsRoot(): string | null {
  return tauriAssetsRoot
}

let convertFileSrcFn: ((p: string, protocol?: string) => string) | null = null

export function convertFileSrc(path: string, protocol?: string): string | null {
  return convertFileSrcFn ? convertFileSrcFn(path, protocol) : null
}

async function loadTauri() {
  const [core, eventMod] = await Promise.all([
    import('@tauri-apps/api/core'),
    import('@tauri-apps/api/event'),
  ])
  return { invoke: core.invoke, listen: eventMod.listen, convertFileSrc: core.convertFileSrc }
}

type UnlistenFn = () => void
type Listener = (event: unknown, ...args: unknown[]) => void

function positionalToNamed(channel: string, args: unknown[]): Record<string, unknown> {
  const names = CHANNEL_ARG_NAMES[channel]
  if (!names) {
    console.warn(`[ipc-shim] no arg-name map for channel "${channel}" — sending empty payload`)
    return {}
  }
  const payload: Record<string, unknown> = {}
  for (let i = 0; i < names.length; i++) {
    if (args[i] !== undefined) payload[names[i]] = args[i]
  }
  return payload
}

export async function installIpcShim(): Promise<void> {
  if (!isTauriHost()) {
    if (!(window as Window & { ipcRenderer?: unknown }).ipcRenderer) {
      installBrowserFallback()
    }
    return
  }
  if ((window as Window & { ipcRenderer?: unknown }).ipcRenderer) return

  const tauri = await loadTauri()
  const listeners = new WeakMap<Listener, Promise<UnlistenFn>>()

  convertFileSrcFn = tauri.convertFileSrc
  try {
    const storageRoot = await tauri.invoke<string>('storage_root', {})
    if (storageRoot) {
      const sep = storageRoot.includes('\\') ? '\\' : '/'
      tauriAssetsRoot = `${storageRoot}${sep}assets`
    }
  } catch (e) {
    console.warn('[ipc-shim] could not resolve Tauri storage root — asset URLs will fall back to omnio-asset://', e)
  }

  const shim: Window['ipcRenderer'] = {
    invoke(channel: string, ...args: unknown[]) {
      const command = tauriCommandFor(channel)
      const payload = positionalToNamed(channel, args)
      return tauri.invoke(command, payload)
    },
    on(channel: string, listener: Listener) {
      const promise = tauri.listen(channel, (event) => {
        listener(null, event.payload)
      })
      listeners.set(listener, promise)
    },
    off(channel: string, ...args: unknown[]) {
      void channel
      const listener = args[0] as Listener | undefined
      if (!listener) return
      const promise = listeners.get(listener)
      if (!promise) return
      listeners.delete(listener)
      promise.then((unlisten) => unlisten()).catch(() => {})
    },
    send(channel: string, ...args: unknown[]) {
      void channel; void args
    },
  }

  ;(window as Window & { ipcRenderer: Window['ipcRenderer'] }).ipcRenderer = shim
}

const BROWSER_STORE_KEY = 'omnio-browser-store'

function readBrowserStore(): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(BROWSER_STORE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return typeof parsed === 'object' && parsed ? parsed as Record<string, unknown> : {}
  } catch { return {} }
}
function writeBrowserStore(next: Record<string, unknown>): void {
  try { localStorage.setItem(BROWSER_STORE_KEY, JSON.stringify(next)) }
  catch {}
}

function browserRoute(channel: string, args: unknown[]): unknown {
  const store = readBrowserStore()
  switch (channel) {
    case 'data:load':
      return {
        items: (store.items as unknown[]) ?? [],
        collections: (store.collections as unknown[]) ?? [],
        settings: (store.settings as unknown) ?? {},
        artists: (store.artists as unknown[]) ?? [],
        arcadeGames: (store.arcadeGames as unknown[]) ?? [],
        gachaGames: (store.gachaGames as unknown[]) ?? [],
        smartLists: (store.smartLists as unknown[]) ?? [],
        playlists: (store.playlists as unknown[]) ?? [],
        tierLists: (store.tierLists as unknown[]) ?? [],
      }
    case 'data:save': {
      const payload = args[0] as Record<string, unknown> | undefined
      if (payload && typeof payload === 'object') writeBrowserStore(payload)
      return true
    }
    case 'data:list-backups':
      return []
    case 'storage:root':
      return 'browser://localStorage'
    case 'updates:check':
      return { ok: true, hasUpdate: false }
    default:
      return { ok: false, error: 'not available in browser mode' }
  }
}

function installBrowserFallback(): void {
  const shim: Window['ipcRenderer'] = {
    invoke(channel: string, ...args: unknown[]) {
      return Promise.resolve(browserRoute(channel, args))
    },
    on() {},
    off() {},
    send() {},
  }
  ;(window as Window & { ipcRenderer: Window['ipcRenderer'] }).ipcRenderer = shim
}
