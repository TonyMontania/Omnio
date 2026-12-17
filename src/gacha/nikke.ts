import type { GachaEvent, GachaInfoAttr, GachaInfoEntry, GachaUnitInfo } from '../types/gacha'
import type { CatalogEntry } from './catalog'
import { cleanWiki, fileUrls, templates } from './unitInfo'

export const NIKKE_WIKI = 'nikke-goddess-of-victory-international.fandom.com'

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')

async function fetchJson(url: string): Promise<Json> {
  const r = await window.ipcRenderer.invoke('gacha:fetch-json', url) as { ok: boolean; data?: unknown; error?: string }
  if (!r?.ok) throw new Error(r?.error ?? 'No answer')
  return obj(r.data)
}

const api = (params: Record<string, string>) => fetchJson(`https://${NIKKE_WIKI}/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`)

export const NIKKE_RARITY: Record<string, number> = { SSR: 3, SR: 2, R: 1 }

export function readNikkeCatalog(data: Json): CatalogEntry[] {
  const out: CatalogEntry[] = []
  for (const p of arr(obj(data.query).pages).map(obj)) {
    const name = str(p.title).trim()
    const cat = arr(p.categories).map((c) => str(obj(c).title).replace(/^Category:/, '')).find((c) => c in NIKKE_RARITY)
    if (name && cat) out.push({ id: name, name, kind: 'character', rarity: NIKKE_RARITY[cat] })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

export async function loadNikkeCatalog(): Promise<CatalogEntry[]> {
  return readNikkeCatalog(await api({
    action: 'query', generator: 'categorymembers', gcmtitle: 'Category:Playable characters', gcmnamespace: '0', gcmlimit: '500',
    prop: 'categories', clcategories: 'Category:SSR|Category:SR|Category:R', cllimit: '500',
  }))
}

export function nikkeText(s: string): string {
  let out = s
  for (let i = 0; i < 5 && /\{\{color\|/i.test(out); i++) out = out.replace(/\{\{color\|[a-z]+\|([^{}|]*)\}\}/gi, '$1')
  return cleanWiki(out)
}

const CLASS: Record<string, string> = { attacker: 'Attacker', defender: 'Defender', supporter: 'Supporter' }
const CODE: Record<string, string> = { fire: 'Fire', water: 'Water', wind: 'Wind', electric: 'Electric', iron: 'Iron' }
const WEAPON: Record<string, string> = { ar: 'Assault Rifle', smg: 'SMG', sg: 'Shotgun', sr: 'Sniper Rifle', rl: 'Rocket Launcher', mg: 'Machine Gun' }
const MAKER: Record<string, string> = { elysion: 'Elysion', missilis: 'Missilis', tetra: 'Tetra', pilgrim: 'Pilgrim', abnormal: 'Abnormal' }
const BURST = ['', 'I', 'II', 'III']

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function nikkeStory(wikitext: string): { title: string; text: string }[] {
  const body = wikitext.replace(/\{\{CharacterInfobox[\s\S]*?\n\}\}/, '')
  const out: { title: string; text: string }[] = []
  const parts = body.split(/^(={2,4})\s*(.+?)\s*\1\s*$/m)
  for (let i = 1; i + 2 < parts.length; i += 3) {
    const title = cleanWiki(parts[i + 1] ?? '')
    if (/^(trivia|gallery|references|notes)$/i.test(title)) break
    const text = nikkeText((parts[i + 2] ?? '')
      .replace(/\{\{(Main|Quote|Spoiler|CharacterTabs)\b[^{}]*\}\}/gi, '')
      .replace(/\[\[File:[^\]]*\]\]/g, ''))
    if (title && text.length > 1 && !/^TBA\.?$/i.test(text)) out.push({ title, text })
  }
  return out
}

export function readNikkePage(wikitext: string, story = '', portrait?: string): GachaUnitInfo {
  const box = templates(wikitext, 'Playable Character')[0] ?? {}
  const table = templates(wikitext, 'Skill table')[0] ?? {}
  const v = (k: string) => cleanWiki(box[k] ?? '').trim()
  const lower = (k: string) => v(k).toLowerCase()
  const skills: GachaInfoEntry[] = []
  if (table.weaponname) skills.push({ kind: 'Normal Attack', name: cleanWiki(table.weaponname), description: nikkeText(table.weapondesc ?? '') })
  for (const n of [1, 2, 3]) {
    const name = cleanWiki(table[`skillname${n}`] ?? '')
    if (!name) continue
    const burst = n === 3 || /burst/i.test(table[`skill${n}`] ?? '')
    const cd = (table[`skillcd${n}`] ?? '').trim()
    skills.push({
      kind: burst ? 'Burst Skill' : `Skill ${n}`,
      name,
      description: [nikkeText(table[`skilldesc${n}`] ?? ''), cd ? `Cooldown: ${cd} s` : ''].filter(Boolean).join('\n'),
    })
  }
  const intro = /\{\{Description\|([\s\S]*?)\}\}\n/.exec(wikitext)?.[1]
  const attrs: GachaInfoAttr[] = [
    { kind: 'class', label: 'Class', value: CLASS[lower('class')] ?? cap(v('class')) },
    { kind: 'element', label: 'Code', value: CODE[lower('code')] ?? cap(v('code')) },
    { kind: 'other', label: 'Burst', value: BURST[Number(v('burst'))] ?? v('burst') },
    { kind: 'weapon', label: 'Weapon', value: WEAPON[lower('weapontype')] ?? v('weapontype').toUpperCase() },
    { kind: 'faction', label: 'Manufacturer', value: MAKER[lower('manufacturer')] ?? cap(v('manufacturer')) },
    { kind: 'other', label: 'Squad', value: v('squad') },
    { kind: 'other', label: 'Release date', value: v('releasedate') },
  ]
  return {
    source: NIKKE_WIKI, fetchedAt: Date.now(),
    intro: intro ? nikkeText(intro) : '',
    attributes: attrs.filter((a) => a.value),
    skills,
    dupes: [],
    lore: story ? nikkeStory(story) : [],
    portrait,
  }
}

async function page(title: string): Promise<{ text: string; images: string[] }> {
  const d = await api({ action: 'parse', page: title, prop: 'wikitext|images', redirects: '1' })
  const p = obj(d.parse)
  if (!p.wikitext) throw new Error(str(obj(d.error).info) || `No wiki page for "${title}"`)
  return { text: str(p.wikitext), images: arr(p.images).map(str) }
}

export async function loadNikke(name: string): Promise<GachaUnitInfo> {
  const main = await page(name)
  const story = await page(`${name}/Story`).then((p) => p.text).catch(() => '')
  const fb = main.images.find((f) => /_FB\.png$/i.test(f) && !f.includes('('))
  const urls = fb ? await fileUrls(NIKKE_WIKI, [fb.replace(/_/g, ' ')]) : new Map<string, string>()
  return readNikkePage(main.text, story, fb ? urls.get(fb.replace(/_/g, ' ')) : undefined)
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

export function nikkeTime(cell: string, fallbackHour: number): number | undefined {
  const d = /(\d{1,2})\s+([a-z]+)\s+(\d{4})/i.exec(cell)
  if (!d) return undefined
  const month = MONTHS.indexOf(d[2].toLowerCase())
  if (month < 0) return undefined
  const t = /(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(cell.slice((d.index ?? 0) + d[0].length))
  const [h, m, s] = t ? [+t[1], +t[2], +(t[3] ?? 0)] : [fallbackHour, 0, 0]
  return Date.UTC(+d[3], month, +d[1], h, m, s) - 9 * 3_600_000
}

export function readNikkeEvents(wikitext: string, art: (file: string) => string | undefined = () => undefined): GachaEvent[] {
  const out: GachaEvent[] = []
  const rows = wikitext.replace(/<!--[\s\S]*?-->/g, '').split(/\n\|-/)
  let carry: { start?: string; end?: string; left: number } = { left: 0 }
  for (const row of rows) {
    const logo = /\[\[File:([^|\]]+?logo\.png)[^\]]*?(?:\|link=([^|\]]*))?\]\]/i.exec(row)
    if (!logo) continue
    let start: string | undefined
    let end: string | undefined
    if (carry.left > 0) {
      start = carry.start
      end = carry.end
      carry.left--
    } else {
      const cells = row.slice((logo.index ?? 0) + logo[0].length).split(/\n\|/).map((c) => c.trim()).filter((c) => /dateformat/i.test(c))
      start = cells[0]
      end = cells[1]
      const span = Number(/rowspan\s*=\s*"?(\d+)/i.exec(start ?? '')?.[1] ?? 1)
      carry = span > 1 ? { start, end, left: span - 1 } : { left: 0 }
    }
    const startAt = nikkeTime(start ?? '', 5)
    const title = (logo[2] || logo[1].replace(/\s*logo\.png$/i, '')).replace(/_/g, ' ').trim()
    if (!startAt || !title) continue
    out.push({ id: `nikke-event-${title}-${startAt}`, title, kind: 'event', startAt, endAt: nikkeTime(end ?? '', 4), image: art(logo[1].replace(/_/g, ' ').trim()) })
  }
  return out
}

export async function fetchNikkeCalendar(): Promise<GachaEvent[]> {
  const { text } = await page('Event')
  const years = text.split(/\|-\|(\d{4})=/)
  const recent = years.length > 1 ? years.slice(0, 5).join('\n') : text
  const files = [...recent.matchAll(/\[\[File:([^|\]]+?logo\.png)/gi)].map((m) => m[1].replace(/_/g, ' ').trim())
  const urls = await fileUrls(NIKKE_WIKI, files)
  return readNikkeEvents(recent, (f) => urls.get(f))
}
