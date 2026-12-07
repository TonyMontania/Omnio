// A character's art gallery: the pictures its wiki keeps for it (splash
// art, outfits and skins, elite and promotion art, character sheets,
// animated sprites and wallpapers, promotional and holiday art), grouped
// as the wiki groups them. Battle animations, videos, screenshots and
// the like are left out: it's the art. Wikis are read from their gallery
// page as the wiki shows it, so pictures that templates add are there
// too. Make Drama's come from its fan database, with each skin's animated
// model to play. Galleries are big, so they're loaded when the tab opens
// and kept for the session, not saved with the entry.

import type { GachaGame, GachaUnitKind } from '../types/gacha'
import { presetOf } from './presets'
import { wikiHost, wikisOf } from './wikiImages'
import { madImage, MAD_SOURCE, madTables } from './makeDrama'
import { loadArkModels, loadNikkeModels } from './models'
import { keepOffline } from './webMirror'

export interface GalleryItem {
  /** The picture or clip at full size. */
  url: string
  /** A smaller one for the grid, when the wiki has it. */
  thumb?: string
  caption?: string
  video?: boolean
  /** An animated model (Spine) to play instead of the picture. */
  spine?: { key: string; versions: SpineVersion[]; background: boolean }
}

/**
 * One copy of an animated model: the folder its files are in, described
 * by its "spine.json" (Make Drama's, one a store), or its files by name.
 */
export interface SpineVersion { store: string; base: string; skel?: string; atlas?: string }

export interface GallerySection { title: string; items: GalleryItem[] }

export interface Gallery {
  sections: GallerySection[]
  /** Where it comes from, to see it there. */
  page: string
}

/** What a skin's model folder says about it: its files and animations ("spine.json"). */
export interface SpineInfo {
  skel: string
  atlas: string
  animations: string[]
  background?: string
  /** Where the background sits, in the skeleton's own units; the view frames it. */
  backgroundArea?: SpineArea
  /** The animations the game itself rests on and reacts with. */
  idle?: string
  touch?: string
}
export interface SpineArea { x: number; y: number; width: number; height: number }

/**
 * A model folder's description, its files resolved against the folder.
 * The background is the one its scene names, placed where the scene puts
 * it; folders that don't say get the usual "<model>_bg.png".
 */
export function readSpineInfo(data: Json, base: string, background: boolean): SpineInfo {
  const at = (f: string) => `${base}/${f}`
  const skel = str(data.skel)
  const anims = (Array.isArray(data.animations) ? data.animations : []).map(str).filter(Boolean)
  const playable = playableAnimations(anims)
  const world = obj(data.world)
  const bg = obj(world.bg)
  const actor = obj(data.actor)
  const named = (v: unknown) => (playable.includes(str(v)) ? str(v) : undefined)
  // The scene's sizes are in game units; the skeleton's are those over its scale.
  const scale = (Number(obj(world.skeleton).dataScale) || 0.01) * (Number(obj(world.skeleton).scale) || 1)
  const w = Number(bg.w) / scale
  const h = Number(bg.h) / scale
  const area = w > 0 && h > 0 ? { x: (Number(bg.x) || 0) / scale - w / 2, y: (Number(bg.y) || 0) / scale - h / 2, width: w, height: h } : undefined
  const tex = str(bg.tex)
  return {
    skel: at(skel),
    atlas: at(str(data.atlas)),
    animations: playable,
    background: tex ? at(tex) : background && skel ? at(skel.replace(/\.skel$/i, '_bg.png')) : undefined,
    ...(tex && area ? { backgroundArea: area } : {}),
    ...(named(actor.idle) ? { idle: named(actor.idle) } : {}),
    ...(named(actor.active) ? { touch: named(actor.active) } : {}),
  }
}

/**
 * The animation a model rests on: its plain idle ("basic/idle",
 * "00_idle_normal", "Idle"), an Arknights chibi's "Relax", any idle, or
 * the first.
 */
export function restingAnimation(list: string[]): string | undefined {
  return list.find((a) => a === 'basic/idle')
    ?? list.find((a) => /(^|\/)(\d+_)?idle(_normal)?$/i.test(a))
    // Arknights chibis stand around in "Relax".
    ?? list.find((a) => /^relax$/i.test(a))
    ?? list.find((a) => /idle/i.test(a))
    ?? list[0]
}

/**
 * Its reaction to being touched, when it has one: "basic/touch", Make
 * Drama's standing skins' "00_active", Arknights chibis' "Interact",
 * NIKKE's "action".
 */
export const touchAnimation = (list: string[]) =>
  list.find((a) => a === 'basic/touch') ?? list.find((a) => /(^|\/)touch$/i.test(a))
    ?? list.find((a) => /(^|\/)(\d+_)?active$/i.test(a)) ?? list.find((a) => /^(interact|action)$/i.test(a))

/** Animations worth picking: mouth shapes only move the lips for voice lines. */
export const playableAnimations = (list: string[]) => list.filter((a) => !/^mouth\//.test(a))

/**
 * A model's files, kept for offline the first time it opens: the copies
 * are used once all the files it needs are kept, the web otherwise.
 */
export async function loadSpineInfo(version: SpineVersion, background: boolean): Promise<SpineInfo> {
  // Named files: the animations are read off the model once it loads.
  if (version.skel && version.atlas) return keptSpine({ skel: version.skel, atlas: version.atlas, animations: [] })
  const described = `${version.base}/spine.json`
  const kept = await keepOffline([described], true)
  const r = await fetch(kept.get(described) ?? described)
  if (!r.ok) throw new Error(`The model isn't there (${r.status})`)
  return keptSpine(readSpineInfo(obj(await r.json()), version.base, background))
}

async function keptSpine(info: SpineInfo): Promise<SpineInfo> {
  const kept = await keepOffline([info.skel, info.atlas, info.background], true)
  const skel = kept.get(info.skel)
  const atlas = kept.get(info.atlas)
  if (!skel || !atlas) return info
  return { ...info, skel, atlas, background: info.background ? kept.get(info.background) ?? info.background : undefined }
}

/** Every picture and clip address in a gallery. */
export const galleryUrls = (g: Gallery): string[] => g.sections.flatMap((s) => s.items.flatMap((i) => [i.url, i.thumb ?? '']))

/** The gallery with each address swapped by `swap` (to its kept copy). */
export function swapGallery(g: Gallery, swap: (u?: string) => string | undefined): Gallery {
  return { ...g, sections: g.sections.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, url: swap(i.url) ?? i.url, thumb: swap(i.thumb) })) })) }
}

/** Where a character's gallery is kept for offline. */
export function galleryKey(game: Pick<GachaGame, 'preset' | 'wiki' | 'wikis'>, name: string, id?: string): string {
  return `gallery-${presetOf(game)?.id ?? 'custom'}-${wikisOf(game).join('+')}-${id ?? name}`
}

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const str = (v: unknown): string => (typeof v === 'string' ? v : '')

async function fetchJson(url: string): Promise<Json> {
  const r = await window.ipcRenderer.invoke('gacha:fetch-json', url) as { ok: boolean; data?: unknown; error?: string }
  if (!r?.ok) throw new Error(r?.error ?? 'No answer')
  return obj(r.data)
}

// Page parts that aren't the gallery: the tabs to the character's other
// pages, navigation boxes, the table of contents, edit links.
const NOT_GALLERY = '.custom-tabs, .navtab, .navtable, .navbox, #toc, .toc, .mw-editsection, .portable-infobox, .reference, .references'
const SKIP_SECTION = /^(contents|navigation|references|notes|see also|external links)$/i
// Sections that aren't art: battle animations and skill previews, videos,
// screenshots and story stills, comics, stickers, other items.
const NOT_ART = /\b(talents?|normal attack|charged attack|plunging|elemental (skill|burst)|skills?|ultimates?|forte|mechanics?|guides?|preview|videos?|shorts?|trailers?|screenshots?|stills?|cutscenes?|cameos?|comics?|stickers?|emotes?|web events?|tcg|genius invokation|paimon|namecards?|light cones?|phone case|album covers?|reforged)\b/i
// Animation sections are battle ones unless they're the character idling.
const ART_ANIMATION = /character screen|idle|lobby|dynamic|wallpaper|sprites?/i
/** Whether a section of the wiki's gallery is the character's art. */
export const isArtSection = (title: string) =>
  !NOT_ART.test(title) && (!/animation|gif/i.test(title) || ART_ANIMATION.test(title))
// Icons in the text (element, rarity, potential pips) aren't gallery pictures.
const MIN_SIZE = 48

const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()

/** The full-size file behind a wiki thumbnail (Fandom's and wiki.gg's). */
export function fullSize(url: string): string {
  return url
    .replace(/\/revision\/latest\/(?:scale-to-width-down|scale-to-height-down|smart\/width)\/[^?]*/, '/revision/latest')
    .replace(/\/images\/thumb\/(.+?)\/\d+px-[^/?]+(\?|$)/, '/images/$1$2')
}

/** The tab labels an element sits in, outermost first (Fandom's tabbers). */
function tabsOf(el: Element): string[] {
  const out: string[] = []
  for (let c = el.closest('.wds-tab__content'); c; c = c.parentElement?.closest('.wds-tab__content') ?? null) {
    const tabber = c.parentElement
    if (!tabber) break
    const panels = Array.from(tabber.children).filter((x) => x.classList.contains('wds-tab__content'))
    const labels = Array.from(tabber.querySelectorAll('.wds-tabs__tab-label')).filter((l) => l.closest('.wds-tabber, .tabber') === tabber.closest('.wds-tabber, .tabber'))
    const label = text(labels[panels.indexOf(c)])
    if (label) out.unshift(label)
  }
  return out
}

/** A gallery page as the wiki shows it (its parsed HTML) in sections. */
export function readWikiGallery(html: string, host: string): GallerySection[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const abs = (u: string) => { try { return new URL(u, `https://${host}`).href } catch { return '' } }
  const sections: GallerySection[] = []
  const seen = new Set<string>()
  // The section and the subsection inside it ("Animations · Normal Attack").
  const heads: string[] = []
  let skipping = false
  const add = (title: string, item: GalleryItem) => {
    if (!item.url || seen.has(item.url)) return
    seen.add(item.url)
    const last = sections[sections.length - 1]
    if (last && last.title === title) last.items.push(item)
    else sections.push({ title, items: [item] })
  }
  for (const el of Array.from(doc.querySelectorAll('h2, h3, h4, img, video'))) {
    if (el.closest(NOT_GALLERY)) continue
    if (/^H\d$/.test(el.tagName)) {
      const h = text(el.querySelector('.mw-headline') ?? el)
      if (!h || el.closest('.pi-item')) continue
      const level = Number(el.tagName[1]) - 2
      heads.length = level
      heads[level] = h
      skipping = SKIP_SECTION.test(heads[0] ?? h)
      continue
    }
    if (skipping) continue
    const named = heads.filter(Boolean)
    const title = [...(named.length > 1 ? [named[0], named[named.length - 1]] : named), ...tabsOf(el)].join(' · ')
    const box = el.closest('.wikia-gallery-item, .gallerybox, figure, .preview-gallery-item')
    const caption = text(box?.querySelector('.lightbox-caption, .wikia-gallery-caption, .gallerytext, figcaption'))
      || el.getAttribute('data-caption') || undefined
    if (el.tagName === 'VIDEO') {
      const src = el.getAttribute('data-src') || el.getAttribute('src') || el.querySelector('source')?.getAttribute('src') || ''
      const poster = el.getAttribute('poster')
      add(title, { url: abs(src), thumb: poster ? abs(poster) : undefined, caption, video: true })
      continue
    }
    if (el.closest('video')) continue
    const src = el.getAttribute('data-src') || el.getAttribute('src') || ''
    if (!src || src.startsWith('data:')) continue
    const w = Number(el.getAttribute('width') || 0)
    const h = Number(el.getAttribute('height') || 0)
    if ((w && w < MIN_SIZE) || (h && h < MIN_SIZE)) continue
    const thumb = abs(src)
    const alt = el.getAttribute('alt') ?? ''
    add(title, { url: fullSize(thumb), thumb, caption: caption || (alt && !/\.(png|jpe?g|gif|webp)$/i.test(alt) ? alt : undefined) })
  }
  return sections
    .filter((s) => isArtSection(s.title))
    // Clips stay where they're the art moving (sprites, animated wallpapers).
    .map((s) => (ART_ANIMATION.test(s.title) ? s : { ...s, items: s.items.filter((i) => !i.video) }))
    .filter((s) => s.items.length > 0)
}

/** Gallery pages to try for a character: "Name/Gallery", "Name/Media", and Arknights' "Name/Form/Gallery". */
export function galleryTitles(preset: string | undefined, name: string): string[] {
  const form = /^(.+?) \((.+)\)$/.exec(name)
  const pages = preset === 'hsr' || preset === 'zzz' ? ['Media', 'Gallery'] : ['Gallery', 'Media']
  return [
    ...pages.map((p) => `${name}/${p}`),
    ...(form ? [`${form[1]}/${form[2]}/Gallery`, `${form[1]}/Gallery`] : []),
  ]
}

// Fandom and wiki.gg keep the API at the root; other wikis often under /w/.
async function wikiApi(host: string, q: URLSearchParams): Promise<Json> {
  try {
    return await fetchJson(`https://${host}/api.php?${q}`)
  } catch (e) {
    if (/\.(fandom\.com|wiki\.gg)$/.test(host)) throw e
    return fetchJson(`https://${host}/w/api.php?${q}`)
  }
}

/** The first of the wikis with a gallery for the character. */
async function firstWikiGallery(hosts: string[], titles: string[]): Promise<Gallery> {
  let last: unknown = new Error('This game has no gallery source yet')
  for (const host of hosts) {
    try { return await wikiGallery(host, titles) } catch (e) { last = e }
  }
  throw last
}

async function wikiGallery(host: string, titles: string[]): Promise<Gallery> {
  let lastError = ''
  for (const title of titles) {
    const q = new URLSearchParams({ action: 'parse', page: title, prop: 'text', redirects: '1', format: 'json', formatversion: '2' })
    try {
      const d = await wikiApi(host, q)
      const html = str(obj(d.parse).text)
      if (!html) { lastError = str(obj(d.error).info); continue }
      const sections = readWikiGallery(html, host)
      if (sections.length) return { sections, page: `https://${host}/wiki/${(str(obj(d.parse).title) || title).replace(/ /g, '_')}` }
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e)
    }
  }
  throw new Error(lastError || 'No gallery on the wiki')
}

/** Make Drama's skin kinds, in the order the game shows them. */
const MAD_KINDS: [string, string][] = [['standing', 'Standing'], ['drama', 'Drama'], ['affection', 'Affection'], ['desire', 'Desire'], ['pleasure', 'Pleasure']]
/** The game's stores: Google Play's files are censored, ONE store's aren't. */
export const MAD_STORES: Record<string, string> = { google: 'Google Play', onestore: 'ONE store' }

/**
 * Where each skin's animated model lives: the fan database keeps them in
 * GitHub repositories served by a CDN, one folder a skin and store
 * ("af_ch0003__google"), or one for both when they're the same.
 */
export function madSkinBases(cdn: Json, key: string, stores: string[]): SpineVersion[] {
  const family = obj(obj(cdn.families).skins)
  const units = obj(family.units)
  const buckets = obj(family.buckets)
  const out: SpineVersion[] = []
  for (const store of stores) {
    const unit = units[`${key}__${store}`] != null ? `${key}__${store}` : units[key] != null ? key : ''
    const bucket = obj(buckets[str(units[unit])])
    if (!unit || !str(bucket.repo)) continue
    const owner = str(bucket.owner) || str(cdn.owner)
    const base = (str(cdn.base) || 'https://cdn.jsdelivr.net/gh').replace(/\/$/, '')
    out.push({ store, base: `${base}/${owner}/${str(bucket.repo)}@${str(bucket.ref) || 'master'}/${str(family.dir) || 'skins'}/${unit}` })
  }
  return out
}

/**
 * Make Drama's art for one character: each skin (it animates when opened),
 * by kind and with both stores' versions, then portrait, cut-in and
 * memory piece.
 */
export function readMadGallery(groups: Record<string, string[]>, code: string, skins: Json[] = [], cdn: Json = {}): GallerySection[] {
  const mine = (group: string) => (groups[group] ?? []).filter((n) => n.split('_').includes(code) || n.toUpperCase().endsWith(`_${code}`))
  // The files are named by internal codes (AF, DS…), nothing to caption them with.
  const pics = (group: string, names: string[]) => names.map((n) => ({ url: madImage(group, n)! }))
  const thumbs = new Set(groups.skin ?? [])
  const portrait = madImage('char', mine('char')[0])
  const kinds = MAD_KINDS.map(([kind, title]) => ({
    title,
    items: skins.filter((s) => str(s.character) === code && str(s.kind) === kind).flatMap((s): GalleryItem[] => {
      const key = str(s.key)
      const upper = key.toUpperCase()
      const versions = madSkinBases(cdn, key, (Array.isArray(s.stores) ? s.stores : []).map(str))
      if (!versions.length) return []
      const thumb = [`Thumbnail_${upper}`, `Thumbnail_Icon_${upper}`].find((n) => thumbs.has(n))
      return [{ url: thumb ? madImage('skin', thumb)! : portrait ?? '', spine: { key, versions, background: s.hasBg === true } }]
    }),
  }))
  return [
    ...kinds,
    { title: 'Portrait', items: pics('char', mine('char')) },
    { title: 'Cut-in', items: pics('cutin', mine('cutin')) },
    { title: 'Items', items: pics('item', mine('item')) },
  ].filter((s) => s.items.length > 0)
}

async function madGallery(name: string, code?: string): Promise<Gallery> {
  const [icons, data, skinList, cdn] = await Promise.all([
    fetchJson(`https://${MAD_SOURCE}/data/icons.json`),
    code ? Promise.resolve(null) : madTables(),
    // Without the models the pictures still show.
    fetchJson(`https://${MAD_SOURCE}/data/skin_list.json`).catch(() => ({} as Json)),
    fetchJson(`https://${MAD_SOURCE}/data/cdn.json`).catch(() => ({} as Json)),
  ])
  let id = code
  if (!id && data) {
    const key = name.trim().toLowerCase()
    const c = Object.values(obj(data.characters)).map(obj).find((x) => Number(x.characterType) === 1 && str(x.nameEn).trim().toLowerCase() === key)
    id = str(c?.code)
  }
  if (!id) throw new Error(`No character called "${name}"`)
  const skins = (Array.isArray(skinList.skins) ? skinList.skins : []).map(obj)
  const sections = readMadGallery(obj(icons.groups) as Record<string, string[]>, id, skins, cdn)
  if (!sections.length) throw new Error('No pictures of this character yet')
  return { sections, page: `https://${MAD_SOURCE}/characters/` }
}

export function hasGallery(game: Pick<GachaGame, 'preset' | 'wiki' | 'wikis'>, kind: GachaUnitKind): boolean {
  if (kind !== 'character') return false
  return presetOf(game)?.id === 'makedrama' || wikisOf(game).length > 0
}

/**
 * The models first, then the wiki's art. Either is enough: without the
 * wiki the models still show, and the other way round. A model shows the
 * wiki's picture with its caption ("Default", a skin's name) where there's
 * one.
 */
export function withModels(wiki: Gallery | null, models: GallerySection[], page: string): Gallery {
  const pics = new Map<string, string>()
  for (const s of wiki?.sections ?? []) for (const i of s.items) {
    const key = i.caption?.trim().toLowerCase()
    if (key && !i.video && !pics.has(key)) pics.set(key, i.thumb ?? i.url)
  }
  const shown = models.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, thumb: i.thumb ?? pics.get(i.caption?.trim().toLowerCase() ?? '') })) }))
  return { sections: [...shown, ...(wiki?.sections ?? [])], page: wiki?.page ?? page }
}

async function galleryWithModels(wiki: Promise<Gallery>, models: Promise<GallerySection[]>, page: string): Promise<Gallery> {
  const [w, m] = await Promise.allSettled([wiki, models])
  const sections = m.status === 'fulfilled' ? m.value : []
  if (w.status === 'rejected' && !sections.length) throw w.reason
  return withModels(w.status === 'fulfilled' ? w.value : null, sections, page)
}

const cache = new Map<string, Promise<Gallery>>()

/** A character's gallery, once a session. */
export function loadGallery(game: Pick<GachaGame, 'preset' | 'wiki' | 'wikis'>, name: string, id?: string): Promise<Gallery> {
  const preset = presetOf(game)
  const hosts = wikisOf(game).map(wikiHost)
  const key = `${preset?.id}:${hosts.join(',')}:${id ?? name}`
  let p = cache.get(key)
  if (!p) {
    // The game's own wikis first, then its preset's.
    const wiki = () => hosts.length
      ? firstWikiGallery(hosts, galleryTitles(preset?.id, preset?.id === 'zzz' || preset?.id === 'endfield' || preset?.id === 'nikke' ? id ?? name : name))
      : Promise.reject(new Error('This game has no gallery source yet'))
    p = preset?.id === 'makedrama'
      ? madGallery(name, id)
      : preset?.id === 'nikke'
        ? galleryWithModels(wiki(), loadNikkeModels(name).then((items) => (items.length ? [{ title: 'Animated', items }] : [])), 'https://nikke-db.github.io/')
        : preset?.id === 'arknights'
          ? galleryWithModels(wiki(), loadArkModels(name), 'https://github.com/isHarryh/Ark-Models')
          : wiki()
    cache.set(key, p)
    p.catch(() => cache.delete(key))
  }
  return p
}
