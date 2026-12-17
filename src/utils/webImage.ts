import { isTauriHost } from './ipc-shim'

const IMG_SRC = /<img[^>]+src=["']([^"']+)["']/i

export function mayHoldWebImage(dt: DataTransfer): boolean {
  const types = Array.from(dt.types ?? [])
  return types.includes('text/uri-list') || types.includes('text/html')
}

export function imageLinkFrom(html: string, text: string): string | null {
  const fromHtml = IMG_SRC.exec(html)?.[1]
  if (fromHtml) return fromHtml.replace(/&amp;/g, '&')
  const line = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l && !l.startsWith('#'))
  if (line && /^(https?:|data:image\/)/i.test(line)) return line
  return null
}

const readFile = (file: File) => new Promise<string>((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(String(r.result))
  r.onerror = () => reject(r.error)
  r.readAsDataURL(file)
})

export async function imageLinkToDataUrl(url: string): Promise<string | null> {
  if (/^data:image\//i.test(url)) return url
  if (!/^https?:/i.test(url)) return null
  if (isTauriHost()) {
    const r = await window.ipcRenderer.invoke('image:fetch-url', url) as string | null
    return typeof r === 'string' ? r : null
  }
  try {
    const res = await fetch(url)
    const blob = await res.blob()
    return blob.type.startsWith('image/') ? await readFile(new File([blob], 'image', { type: blob.type })) : null
  } catch {
    return null
  }
}

export function holdsImage(dt: DataTransfer | null): boolean {
  if (!dt) return false
  if (Array.from(dt.files ?? []).some((f) => f.type.startsWith('image/'))) return true
  return !!imageLinkFrom(dt.getData('text/html'), dt.getData('text/uri-list') || dt.getData('text/plain'))
}

export async function webImageFrom(dt: DataTransfer | null): Promise<string | null> {
  if (!dt) return null
  const file = Array.from(dt.files ?? []).find((f) => f.type.startsWith('image/'))
  if (file) return readFile(file)
  const link = imageLinkFrom(dt.getData('text/html'), dt.getData('text/uri-list') || dt.getData('text/plain'))
  return link ? imageLinkToDataUrl(link) : null
}
