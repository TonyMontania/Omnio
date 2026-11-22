// Files dropped on the app window. Tauri catches drops natively (the web
// view's own HTML5 drop doesn't receive files reliably on Windows, and an
// Explorer .zip often isn't readable as a File at all), and hands over the
// files' paths instead of their bytes. Drop zones register here; the zone
// under the pointer is highlighted while dragging and gets the paths on
// drop. Outside the desktop app (browser preview, phones) nothing is
// installed and zones keep using their HTML5 handlers.

import { isTauriHost } from './ipc-shim'

type Handler = (paths: string[]) => void

const zones = new Map<HTMLElement, Handler>()
let hovered: HTMLElement | null = null
let installed = false

/** True once the window delivers drops as paths; HTML5 drop handlers then step aside so a file isn't added twice. */
export function nativeDropActive(): boolean {
  return installed
}

/** Callback ref that makes an element a drop zone for `handler`. */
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
      // Positions arrive in physical pixels.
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

/** The first image among dropped paths, read as a data URL. */
export async function readDroppedImage(paths: string[]): Promise<string | null> {
  const path = paths.find((p) => IMAGE_EXT.test(p))
  if (!path) return null
  const url = await window.ipcRenderer.invoke('image:read-path', path) as string | null
  return typeof url === 'string' ? url : null
}

/** File name of a path, for messages. */
export function baseName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path
}

/**
 * Native file picker on desktop: the chosen paths ([] when cancelled), or
 * null where there's none (browser preview, phones) so the caller falls
 * back to its <input type="file">.
 */
export async function pickFilesNatively(title: string): Promise<string[] | null> {
  if (!isTauriHost() || /Android/i.test(navigator.userAgent)) return null
  const paths = await window.ipcRenderer.invoke('dialog:pick-files', title) as string[] | null
  return Array.isArray(paths) ? paths : []
}
