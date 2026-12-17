import { dropZoneRef, nativeDropActive, readDroppedImage } from './nativeDrop'
import { holdsImage, mayHoldWebImage, webImageFrom } from './webImage'
import type { ChangeEvent } from 'react'
import { invoke } from './ipc'

export function sanitizeForFilename(raw: string): string {
  if (!raw) return ''
  // eslint-disable-next-line no-control-regex
  const noBad = raw.replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/g, '')
  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(noBad)) return `_${noBad}`
  return noBad.slice(0, 80)
}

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

export function pickImageToDataUrl(onData: (dataUrl: string) => void) {
  return async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    try { onData(await fileToDataUrl(f)) } catch {}
    e.target.value = ''
  }
}

export function imageDropHandlers(onData: (dataUrl: string) => void) {
  return {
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
      if (nativeDropActive() && e.dataTransfer.files.length > 0) return
      try {
        const dataUrl = await webImageFrom(e.dataTransfer)
        if (dataUrl) onData(dataUrl)
      } catch {}
    },
    tabIndex: 0,
    onPaste: (e: React.ClipboardEvent) => {
      if ((e.target as HTMLElement).matches('input, textarea')) return
      if (!holdsImage(e.clipboardData)) return
      e.preventDefault()
      void webImageFrom(e.clipboardData).then((d) => { if (d) onData(d) }).catch(() => {})
    },
  }
}

export async function exportItemAsJson(item: Record<string, unknown>, suggestedName: string): Promise<void> {
  const r = await invoke('item:export-json', item, suggestedName)
  if (r.ok) {
    window.dispatchEvent(new CustomEvent('omnio-toast', { detail: `Exported to ${r.path}` }))
  } else if (!r.canceled) {
    window.dispatchEvent(new CustomEvent('omnio-toast', { detail: `Export failed — ${r.error ?? 'unknown'}` }))
  }
}
