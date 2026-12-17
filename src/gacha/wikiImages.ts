import type { GachaGame, GachaUnit } from '../types/gacha'
import { GACHA_PRESETS } from './presets'
import { assetBasename } from '../utils/files'
import { unitKey, type RosterEntry } from './roster'

export function wikisOf(game: Pick<GachaGame, 'wiki' | 'wikis' | 'preset'>): string[] {
  const own = (game.wikis?.length ? game.wikis : [game.wiki]).map((w) => w?.trim()).filter((w): w is string => !!w)
  if (own.length) return own
  const preset = GACHA_PRESETS.find((p) => p.id === game.preset)?.wiki
  return preset ? [preset] : []
}

export function parseWiki(input: string): string {
  const v = input.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '')
  const host = v.split(/[/?#]/)[0].replace(/:\d+$/, '')
  const fandom = /^([a-z0-9-]+)\.fandom\.com$/.exec(host)
  if (fandom) return fandom[1]
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return host
  return host.replace(/[^a-z0-9-]/g, '')
}

export function parseWikis(input: string): string[] {
  return [...new Set(input.split(/[\n,]+/).map(parseWiki).filter(Boolean))]
}

export const wikiHost = (wiki: string) => (wiki.includes('.') ? wiki : `${wiki}.fandom.com`)

interface Found { key: string; path: string }

type PortraitGame = Pick<GachaGame, 'wiki' | 'wikis' | 'preset'>

const PRESET_PORTRAITS: Record<string, { host: string; load: (names: string[]) => Promise<Record<string, string>> }> = {
  makedrama: { host: 'mad.altterisk.cc', load: async (names) => (await import('./makeDrama')).madPortraits(names) },
}

export const portraitSourcesOf = (game: PortraitGame): string[] => {
  const own = game.preset ? PRESET_PORTRAITS[game.preset]?.host : undefined
  return [...(own ? [own] : []), ...wikisOf(game).map(wikiHost)]
}

export const hasPortraitSource = (game: PortraitGame) => portraitSourcesOf(game).length > 0

export async function fetchPortraits(from: string | string[] | PortraitGame, entries: RosterEntry[], onProgress?: (done: number, total: number) => void): Promise<{ found: Found[]; error?: string }> {
  const game = typeof from === 'object' && !Array.isArray(from) ? from : null
  const list = (game ? wikisOf(game) : Array.isArray(from) ? from : [from]).filter(Boolean)
  if (entries.length === 0) return { found: [] }
  const images: Record<string, string> = {}
  let reachError = ''
  let reached = false
  const own = game?.preset ? PRESET_PORTRAITS[game.preset] : undefined
  if (own) {
    try {
      Object.assign(images, await own.load(entries.map((e) => e.name)))
      reached = true
    } catch (e) {
      reachError = e instanceof Error ? e.message : String(e)
    }
  }
  for (const wiki of list) {
    const left = entries.filter((e) => !images[e.name]).map((e) => e.name)
    if (left.length === 0) break
    const res = await window.ipcRenderer.invoke('fandom:page-images', wiki, left) as { ok: boolean; data?: { images: Record<string, string> }; error?: string }
    if (!res?.ok) { reachError = res?.error ?? 'No answer'; continue }
    reached = true
    for (const [name, url] of Object.entries(res.data?.images ?? {})) if (!images[name]) images[name] = url
  }
  if (!reached) return { found: [], error: reachError || 'No answer' }
  const found: Found[] = []
  let failed = ''
  let done = 0
  for (const e of entries) {
    const url = images[e.name]
    if (url) {
      const dl = await window.ipcRenderer.invoke('image:download', url, 'gacha', 'portrait', assetBasename(e.name, 'portrait')) as { ok: boolean; path?: string; error?: string }
      if (dl?.ok && dl.path) found.push({ key: e.key, path: dl.path })
      else failed = dl?.error ?? 'Download failed'
    }
    onProgress?.(++done, entries.length)
  }
  return { found, error: found.length === 0 && failed ? failed : undefined }
}

export function withPortraits(game: GachaGame, entries: RosterEntry[], found: Found[]): GachaUnit[] {
  const units = [...(game.units ?? [])]
  for (const f of found) {
    const i = units.findIndex((u) => unitKey(u.name) === f.key)
    if (i >= 0) {
      units[i] = { ...units[i], portrait: f.path }
      continue
    }
    const e = entries.find((x) => x.key === f.key)
    if (e) units.push({ id: crypto.randomUUID(), name: e.name, kind: e.kind, rarity: e.rarity, baseCopies: 0, portrait: f.path, createdAt: Date.now() })
  }
  return units
}
