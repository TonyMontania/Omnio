import { isTauriHost } from './ipc-shim'

type Handler = (paths: string[]) => void

const zones = new Map<HTMLElement, Handler>()
let hovered: HTMLElement | null = null
let installed = false

export function nativeDropActive(): boolean {
  return installed
}

export function dropZoneRef(handler: Handler): (el: HTMLElement | null) => void {
  let current: HTMLElement | null = null
  return (el) => {
    if (current && current !== el) zones.delete(current)
    current = el
    if (el) zones.set(el, handler)
  }
}

function zoneAt(x: number, y: number): HTMLElement | null {
  let el = document.elementFromPoint(x, y) as HTMLElement | null
  while (el && !zones.has(el)) el = el.parentElement
  return el
}

function highlight(el: HTMLElement | null) {
  if (hovered === el) return
  hovered?.removeAttribute('data-dropzone-active')
  hovered = el
  hovered?.setAttribute('data-dropzone-active', '1')
}

export async function installNativeDrop(): Promise<void> {
  if (!isTauriHost() || /Android/i.test(navigator.userAgent)) return
  try {
    const { getCurrentWebview } = await import('@tauri-apps/api/webview')
    await getCurrentWebview().onDragDropEvent(({ payload }) => {
      if (payload.type === 'leave') { highlight(null); return }
      const dpr = window.devicePixelRatio || 1
      const zone = zoneAt(payload.position.x / dpr, payload.position.y / dpr)
      if (payload.type === 'drop') {
        highlight(null)
        if (zone && payload.paths.length > 0) zones.get(zone)?.(payload.paths)
      } else {
        highlight(zone)
      }
    })
    installed = true
  } catch (e) {
    console.warn('[nativeDrop] file drops unavailable', e)
  }
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|svg|ico)$/i

export async function readDroppedImage(paths: string[]): Promise<string | null> {
  const path = paths.find((p) => IMAGE_EXT.test(p))
  if (!path) return null
  const url = await window.ipcRenderer.invoke('image:read-path', path) as string | null
  return typeof url === 'string' ? url : null
}

export function baseName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path
}

export async function pickFilesNatively(title: string): Promise<string[] | null> {
  if (!isTauriHost() || /Android/i.test(navigator.userAgent)) return null
  const paths = await window.ipcRenderer.invoke('dialog:pick-files', title) as string[] | null
  return Array.isArray(paths) ? paths : []
}
