// Who publishes a manga or comic in English and in Spanish. English
// comes from MangaUpdates' publisher list; Spanish from the Spanish
// Wikipedia infobox, which names each country's edition with its flag.

import type { License } from '../types/entities'
import type { AnyItem } from '../types'
import { pickSeries, type MuHit, type MuSeries } from './chapterSync'

/** Spanish-speaking countries as their flag templates name them. */
const SPANISH: Record<string, string> = {
  esp: 'España', españa: 'España', spain: 'España',
  mex: 'México', méxico: 'México', mexico: 'México',
  arg: 'Argentina', argentina: 'Argentina',
  chl: 'Chile', chi: 'Chile', chile: 'Chile',
  col: 'Colombia', colombia: 'Colombia',
  per: 'Perú', perú: 'Perú', peru: 'Perú',
  ury: 'Uruguay', uru: 'Uruguay', uruguay: 'Uruguay',
  ven: 'Venezuela', venezuela: 'Venezuela',
  ecu: 'Ecuador', ecuador: 'Ecuador',
}

/** English publishers from a MangaUpdates series. */
export function englishLicenses(series: Pick<MuSeries, 'publishers'>): License[] {
  const names = (series.publishers ?? [])
    .filter((p) => p.type === 'English' && p.publisher_name?.trim())
    .map((p) => p.publisher_name!.trim())
  return [...new Set(names)].map((publisher) => ({ lang: 'en', publisher }))
}

/** Plain text of a bit of wikitext: links to their label, templates and refs gone. */
function plain(s: string): string {
  return s
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/<ref[\s\S]*?<\/ref>/gi, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/'{2,}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[,;:·-]+|[,;:·-]+$/g, '')
    .trim()
}

/** The value of an infobox field, up to the next field. */
function field(wikitext: string, name: string): string | undefined {
  const m = wikitext.match(new RegExp(`\\|\\s*${name}\\s*=([\\s\\S]*?)(?=\\n\\s*\\|\\s*[\\w ]+=|\\n\\}\\})`, 'i'))
  return m?.[1]
}

/** Spanish publishers from a Spanish Wikipedia article, grouped with their countries. */
export function spanishLicenses(wikitext: string): License[] {
  const value = field(wikitext, 'editorial[ _]otros') ?? field(wikitext, 'editoriales[ _]otros')
  if (!value) return []
  const byPublisher = new Map<string, string[]>()
  for (const line of value.split(/<br\s*\/?>|<li>|\n|\*/i)) {
    const flags = [...line.matchAll(/\{\{\s*(?:bandera|bandera2|flag|flagicon)?\s*\|?\s*([^|}]+?)\s*(?:\|[^}]*)?\}\}/gi)].map((m) => m[1].trim().toLowerCase())
    const countries = flags.map((f) => SPANISH[f]).filter((c): c is string => !!c)
    if (!countries.length) continue
    for (const piece of plain(line).split(/\s*(?:,|\/| y )\s*/)) {
      // Editions that ended don't count.
      if (/\((?:antes|anterior|expirad|cancelad|formerly)/i.test(piece)) continue
      const name = piece.replace(/\s*\([^)]*\)/g, '').trim()
      if (!name) continue
      byPublisher.set(name, [...new Set([...(byPublisher.get(name) ?? []), ...countries])])
    }
  }
  return [...byPublisher.entries()].map(([publisher, countries]) => ({ lang: 'es', publisher, countries }))
}

/** One line per language: "Viz Media" / "Panini (España, México)". */
export function licenseLine(list: License[], lang: License['lang']): string | null {
  const own = list.filter((l) => l.lang === lang)
  if (!own.length) return null
  return own.map((l) => (l.countries?.length ? `${l.publisher} (${l.countries.join(', ')})` : l.publisher)).join(' · ')
}

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string }

/** English and Spanish publishers of a series, looked up by its titles. Empty when neither source knows it. */
export async function lookupLicenses(item: Pick<AnyItem, 'title' | 'categoryId' | 'alternativeTitles' | 'mangaupdatesId' | 'releaseYear'>): Promise<License[]> {
  const invoke = window.ipcRenderer.invoke as (channel: string, ...args: unknown[]) => Promise<unknown>
  const english = async (): Promise<License[]> => {
    let id = item.mangaupdatesId || undefined
    if (!id) {
      const hits = await invoke('mangaupdates:search', item.title) as Envelope<MuHit[]>
      id = hits.ok ? pickSeries(hits.data, item as AnyItem)?.id : undefined
    }
    if (!id) return []
    const series = await invoke('mangaupdates:series', id) as Envelope<MuSeries>
    return series.ok ? englishLicenses(series.data) : []
  }
  const spanish = async (): Promise<License[]> => {
    const page = await invoke('wikipedia:es-wikitext', item.title) as Envelope<{ wikitext: string }>
    return page.ok ? spanishLicenses(page.data.wikitext) : []
  }
  const [en, es] = await Promise.all([english().catch(() => []), spanish().catch(() => [])])
  return [...en, ...es]
}
