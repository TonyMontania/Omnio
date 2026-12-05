// Repeat-forever helpers around <input type="file"> pickers. The renderer
// never talks to the disk directly — cover / banner / logo uploads all go
// through image:save in the main process, which decodes the data URL and
// writes bytes under assets/. These helpers just shorten "get a File out of
// an event and turn it into a data URL".

import { dropZoneRef, nativeDropActive, readDroppedImage } from './nativeDrop'
import { holdsImage, mayHoldWebImage, webImageFrom } from './webImage'
import type { ChangeEvent } from 'react'
import { invoke } from './ipc'

// Filename-safe version of `raw` — strips filesystem-reserved chars, collapses
// whitespace, trims. Mirrors sanitize_asset_name in src-tauri/src/util.rs so both
// sides pick the same on-disk name for the same title.
export function sanitizeForFilename(raw: string): string {
  if (!raw) return ''
  // eslint-disable-next-line no-control-regex
  const noBad = raw.replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/g, '')
  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(noBad)) return `_${noBad}`
  return noBad.slice(0, 80)
}

// Compose the filename base ("Metro 2033 Redux cover") that gets passed to
// image:save / image:download. Keeping this in one place means the renderer
// and the main-process auto-rename step produce byte-identical names, so the
// rename step short-circuits on the common case.
// Wrap image:download so a fetch failure isn't silent — every fetcher
// previously took `null` to mean "failed" but had no way to tell the user
// why. Now the main process returns { ok, path | error } and this helper
// dispatches a window event with the reason so App.tsx can show a toast,
// while presenting the old string-or-null shape to callers.
export async function downloadImageAsset(url: string, categoryId: string, kind: string, basename?: string): Promise<string | null> {
  const r = await invoke('image:download', url, categoryId, kind, basename)
  if (r.ok) return r.path
  window.dispatchEvent(new CustomEvent('omnio-image-download-error', { detail: { url, kind, error: r.error } }))
  return null
}

export function assetBasename(hint: string | undefined, kind: string, subLabel?: string | number): string | undefined {
  const clean = sanitizeForFilename(hint ?? '')
  if (!clean) return undefined
  const sub = subLabel === undefined || subLabel === null || subLabel === '' ? '' : sanitizeForFilename(String(subLabel))
  return sub ? `${clean} ${kind} ${sub}` : `${clean} ${kind}`
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Unexpected file reader result'))
    }
    reader.readAsDataURL(file)
  })
}

// Convenience: wire up an <input type="file" onChange> to a state setter
// that expects a data URL. Handles the "no file selected" branch and clears
// the input so picking the same file twice still fires onChange.
export function pickImageToDataUrl(onData: (dataUrl: string) => void) {
  return async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    try { onData(await fileToDataUrl(f)) } catch { /* silent — user gets no cover, that's fine */ }
    e.target.value = ''
  }
}

// Drag-and-drop image upload handlers. Returned object spreads onto any
// container div — the visual "dragover" styling lives in CSS via
// data-dropzone-active. Only fires the callback for image mimes so a
// user dragging a text file over the cover slot doesn't corrupt state.
export function imageDropHandlers(onData: (dataUrl: string) => void) {
  return {
    // Desktop: files dropped on the window arrive as paths (nativeDrop.ts).
    ref: dropZoneRef(async (paths) => {
      const dataUrl = await readDroppedImage(paths)
      if (dataUrl) onData(dataUrl)
    }),
    onDragOver: (e: React.DragEvent) => {
      const hasFile = Array.from(e.dataTransfer.items ?? []).some((it) => it.kind === 'file')
      if (!hasFile && !mayHoldWebImage(e.dataTransfer)) return
      e.preventDefault()
      const el = e.currentTarget as HTMLElement
      el.setAttribute('data-dropzone-active', '1')
    },
    onDragLeave: (e: React.DragEvent) => {
      const el = e.currentTarget as HTMLElement
      el.removeAttribute('data-dropzone-active')
    },
    onDrop: async (e: React.DragEvent) => {
      e.preventDefault()
      const el = e.currentTarget as HTMLElement
      el.removeAttribute('data-dropzone-active')
      // Files go through the native drop on desktop; a link from a browser doesn't.
      if (nativeDropActive() && e.dataTransfer.files.length > 0) return
      try {
        const dataUrl = await webImageFrom(e.dataTransfer)
        if (dataUrl) onData(dataUrl)
      } catch { /* silent */ }
    },
    // Focus the zone (click or Tab) and paste an image, or an image's link, copied in a browser.
    tabIndex: 0,
    onPaste: (e: React.ClipboardEvent) => {
      if ((e.target as HTMLElement).matches('input, textarea')) return
      if (!holdsImage(e.clipboardData)) return
      e.preventDefault()
      void webImageFrom(e.clipboardData).then((d) => { if (d) onData(d) }).catch(() => {})
    },
  }
}

// Export one item as JSON. Renderer sends the whole item + a suggested
// filename; main opens a Save dialog, writes pretty-printed JSON, returns
// { ok, path } | { ok: false, error | canceled }. On success we dispatch
// an `omnio-toast` event so App's toast bar picks it up without every
// detail modal needing its own toast plumbing.
export async function exportItemAsJson(item: Record<string, unknown>, suggestedName: string): Promise<void> {
  const r = await invoke('item:export-json', item, suggestedName)
  if (r.ok) {
    window.dispatchEvent(new CustomEvent('omnio-toast', { detail: `Exported to ${r.path}` }))
  } else if (!r.canceled) {
    window.dispatchEvent(new CustomEvent('omnio-toast', { detail: `Export failed — ${r.error ?? 'unknown'}` }))
  }
}
