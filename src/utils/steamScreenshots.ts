// Screenshots Steam took of a game, brought into its gallery. Steam
// names each file by date and time, so a file already in the gallery
// under the same name is skipped.

import type { AnyItem, Screenshot } from '../types'
import { steamAppIdFromLinks } from './steamAchievements'

export interface SteamShot {
  path: string
  name: string
  takenAt: number
  /** Steam's own small copy, when it made one. */
  thumb?: string | null
}

type Envelope = { ok: true; data: { files: SteamShot[] } } | { ok: false; error: string }

/** Files in Steam's screenshot folder for this app id. Throws 'no-steam' when Steam isn't found. */
export async function listSteamShots(appid: string): Promise<SteamShot[]> {
  const r = await window.ipcRenderer.invoke('steam:screenshots', Number(appid)) as Envelope
  if (!r?.ok) throw new Error(r && 'error' in r ? r.error : 'not available')
  return r.data.files
}

/** The Steam screenshots not yet in the gallery. */
export function newShots(files: SteamShot[], gallery: Screenshot[]): SteamShot[] {
  const have = new Set(gallery.map((s) => s.filename.toLowerCase()))
  return files.filter((f) => !have.has(f.name.toLowerCase()))
}

/** Copies the new Steam screenshots into the game's folder; newest first, like the gallery. */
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

/** A game whose Steam screenshots can be looked for. */
export function steamShotsAppId(item: AnyItem): string | null {
  if (item.categoryId !== 'videojuegos' || !item.title.trim()) return null
  return steamAppIdFromLinks(item.storeLinks)
}
