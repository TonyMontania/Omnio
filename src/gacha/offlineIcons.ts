// Game data arrives with its art and icons as web addresses. They're saved
// with the library right after loading, so a page shows them offline; one
// that couldn't be saved keeps its address and is tried again later.

import type { GachaUnitInfo } from '../types/gacha'
import { assetBasename } from '../utils/files'

const isRemote = (v?: string) => !!v && /^https?:/i.test(v)

/** True while any of the page's images is still only on the web. */
export function hasRemoteImages(info?: GachaUnitInfo): boolean {
  if (!info) return false
  return isRemote(info.portrait) || info.skills.some((s) => isRemote(s.icon)) || info.dupes.some((d) => isRemote(d.icon))
}

async function save(url: string, kind: string, name: string): Promise<string> {
  const res = await window.ipcRenderer.invoke('image:download', url, 'gacha', kind, assetBasename(name, kind === 'skills' ? 'icon' : 'art')) as { ok: boolean; path?: string }
  return res?.ok && res.path ? res.path : url
}

/** The info with every web image saved locally, a few at a time. */
export async function saveInfoImages(info: GachaUnitInfo, unitName: string): Promise<GachaUnitInfo> {
  const jobs: (() => Promise<void>)[] = []
  const out: GachaUnitInfo = { ...info, skills: info.skills.map((s) => ({ ...s })), dupes: info.dupes.map((d) => ({ ...d })) }
  if (isRemote(out.portrait)) jobs.push(async () => { out.portrait = await save(out.portrait!, 'portrait', unitName) })
  for (const list of [out.skills, out.dupes]) {
    for (const e of list) {
      if (isRemote(e.icon)) jobs.push(async () => { e.icon = await save(e.icon!, 'skills', `${unitName} - ${e.name}`) })
    }
  }
  let next = 0
  const worker = async () => { while (next < jobs.length) await jobs[next++]() }
  await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker))
  return out
}
