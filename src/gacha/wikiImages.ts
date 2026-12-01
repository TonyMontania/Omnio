// Portraits from the game's Fandom wiki: the main image of the page with
// the character's or weapon's name (a card, splash art or icon), saved
// like any other image so it works offline afterwards.

import type { GachaGame, GachaUnit } from '../types/gacha'
import { GACHA_PRESETS } from './presets'
import { assetBasename } from '../utils/files'
import { unitKey, type RosterEntry } from './roster'

/** Subdomain of the game's wiki on fandom.com, if known. */
export function wikiOf(game: GachaGame): string | undefined {
  const own = game.wiki?.trim()
  if (own) return own
  return GACHA_PRESETS.find((p) => p.id === game.preset)?.wiki
}

/**
 * A pasted address or name → what the lookup takes: the subdomain for
 * Fandom ("genshin-impact"), the whole host for wiki.gg ("arknights.wiki.gg").
 */
export function parseWiki(input: string): string {
  const v = input.trim().toLowerCase().replace(/^https?:\/\//, '')
  const gg = /^([a-z0-9-]+\.wiki\.gg)/.exec(v)
  if (gg) return gg[1]
  const fandom = /^([a-z0-9-]+)\.fandom\.com/.exec(v)
  return fandom ? fandom[1] : v.replace(/[^a-z0-9-]/g, '')
}

/** Address of the wiki, for showing. */
export const wikiHost = (wiki: string) => (wiki.includes('.') ? wiki : `${wiki}.fandom.com`)

interface Found { key: string; path: string }

/**
 * Looks up and saves a portrait for each entry. Returns the saved paths
 * by roster key, and an error message when the wiki couldn't be reached.
 */
export async function fetchPortraits(wiki: string, entries: RosterEntry[], onProgress?: (done: number, total: number) => void): Promise<{ found: Found[]; error?: string }> {
  const names = entries.map((e) => e.name)
  const res = await window.ipcRenderer.invoke('fandom:page-images', wiki, names) as { ok: boolean; data?: { images: Record<string, string> }; error?: string }
  if (!res?.ok) return { found: [], error: res?.error ?? 'No answer' }
  const images = res.data?.images ?? {}
  const found: Found[] = []
  let failed = ''
  let done = 0
  for (const e of entries) {
    const url = images[e.name]
    if (url) {
      const dl = await window.ipcRenderer.invoke('image:download', url, 'gacha', 'portrait', assetBasename(e.name, 'portrait')) as { ok: boolean; path?: string; error?: string }
      if (dl?.ok && dl.path) found.push({ key: e.key, path: dl.path })
      // The wiki has it but the download failed: say why rather than "not found".
      else failed = dl?.error ?? 'Download failed'
    }
    onProgress?.(++done, entries.length)
  }
  return { found, error: found.length === 0 && failed ? failed : undefined }
}

/** The game's units with the found portraits set, adding units the log alone had. */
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
