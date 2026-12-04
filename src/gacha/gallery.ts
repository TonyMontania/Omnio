// A character's art gallery: the pictures its wiki keeps for it (splash
// art, outfits and skins, elite and promotion art, character sheets,
// animated sprites and wallpapers, promotional and holiday art), grouped
// as the wiki groups them. Battle animations, videos, screenshots and
// the like are left out: it's the art. Wikis are read from their gallery page as the wiki shows it, so
// pictures that templates add are there too; Make Drama's come from its
// fan database. Galleries are big, so they're loaded when the tab opens
// and kept for the session, not saved with the entry.

import type { GachaGame, GachaUnitKind } from '../types/gacha'
import { presetOf } from './presets'
import { wikiHost } from './wikiImages'
import { madImage, MAD_SOURCE, madTables } from './makeDrama'

export interface GalleryItem {
  /** The picture or clip at full size. */
  url: string
  /** A smaller one for the grid, when the wiki has it. */
  thumb?: string
  caption?: string
  video?: boolean
}

export interface GallerySection { title: string; items: GalleryItem[] }

export interface Gallery {
  sections: GallerySection[]
  /** Where it comes from, to see it there. */
  page: string
  /** Where the character's animations can be played, when the source has a viewer. */
  viewer?: string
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

async function wikiGallery(host: string, titles: string[]): Promise<Gallery> {
  let lastError = ''
  for (const title of titles) {
    const q = new URLSearchParams({ action: 'parse', page: title, prop: 'text', redirects: '1', format: 'json', formatversion: '2' })
    try {
      const d = await fetchJson(`https://${host}/api.php?${q}`)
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

/** Make Drama's art for one character: portrait, outfits, cut-in and memory piece. */
export function readMadGallery(groups: Record<string, string[]>, code: string): GallerySection[] {
  const mine = (group: string) => (groups[group] ?? []).filter((n) => n.split('_').includes(code) || n.toUpperCase().endsWith(`_${code}`))
  // The files are named by internal codes (AF, DS…), nothing to caption them with.
  const pics = (group: string, names: string[]) => names.map((n) => ({ url: madImage(group, n)! }))
  return [
    { title: 'Portrait', items: pics('char', mine('char')) },
    { title: 'Outfits', items: pics('skin', mine('skin')) },
    { title: 'Cut-in', items: pics('cutin', mine('cutin')) },
    { title: 'Items', items: pics('item', mine('item')) },
  ].filter((s) => s.items.length > 0)
}

async function madGallery(name: string, code?: string): Promise<Gallery> {
  const [icons, data] = await Promise.all([fetchJson(`https://${MAD_SOURCE}/data/icons.json`), code ? Promise.resolve(null) : madTables()])
  let id = code
  if (!id && data) {
    const key = name.trim().toLowerCase()
    const c = Object.values(obj(data.characters)).map(obj).find((x) => Number(x.characterType) === 1 && str(x.nameEn).trim().toLowerCase() === key)
    id = str(c?.code)
  }
  if (!id) throw new Error(`No character called "${name}"`)
  const sections = readMadGallery(obj(icons.groups) as Record<string, string[]>, id)
  if (!sections.length) throw new Error('No pictures of this character yet')
  return { sections, page: `https://${MAD_SOURCE}/characters/`, viewer: `https://${MAD_SOURCE}/viewer/` }
}

export function hasGallery(game: Pick<GachaGame, 'preset'>, kind: GachaUnitKind): boolean {
  if (kind !== 'character') return false
  const preset = presetOf(game)
  return !!preset && (preset.id === 'makedrama' || !!preset.wiki)
}

const cache = new Map<string, Promise<Gallery>>()

/** A character's gallery, once a session. */
export function loadGallery(game: Pick<GachaGame, 'preset'>, name: string, id?: string): Promise<Gallery> {
  const preset = presetOf(game)
  const key = `${preset?.id}:${id ?? name}`
  let p = cache.get(key)
  if (!p) {
    p = preset?.id === 'makedrama'
      ? madGallery(name, id)
      : preset?.wiki
        ? wikiGallery(wikiHost(preset.wiki), galleryTitles(preset.id, preset.id === 'zzz' || preset.id === 'endfield' || preset.id === 'nikke' ? id ?? name : name))
        : Promise.reject(new Error('This game has no gallery source yet'))
    cache.set(key, p)
    p.catch(() => cache.delete(key))
  }
  return p
}
