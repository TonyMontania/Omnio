import type { AnyItem, Screenshot } from '../types'
import { steamAppIdFromLinks } from './steamAchievements'

export interface SteamShot {
  path: string
  name: string
  takenAt: number
  thumb?: string | null
}

type Envelope = { ok: true; data: { files: SteamShot[] } } | { ok: false; error: string }

export async function listSteamShots(appid: string): Promise<SteamShot[]> {
  const r = await window.ipcRenderer.invoke('steam:screenshots', Number(appid)) as Envelope
  if (!r?.ok) throw new Error(r && 'error' in r ? r.error : 'not available')
  return r.data.files
}

export function newShots(files: SteamShot[], gallery: Screenshot[]): SteamShot[] {
  const have = new Set(gallery.map((s) => s.filename.toLowerCase()))
  return files.filter((f) => !have.has(f.name.toLowerCase()))
}

export async function importSteamShots(
  files: SteamShot[], categoryId: string, title: string,
): Promise<{ added: Screenshot[]; failed: number }> {
  const added: Screenshot[] = []
  let failed = 0
  for (const f of files) {
    const res = await window.ipcRenderer.invoke('asset-blob:save-from-path', 'screenshots', categoryId, title, f.path) as { ok: boolean; entry?: Screenshot }
    if (res?.ok && res.entry) added.push(res.entry)
    else failed++
  }
  return { added: added.reverse(), failed }
}

export function steamShotsAppId(item: AnyItem): string | null {
  if (item.categoryId !== 'videojuegos' || !item.title.trim()) return null
  return steamAppIdFromLinks(item.storeLinks)
}
