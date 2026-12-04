// Printable catalog of a collection, saved as PDF through the system's
// print dialog. "Inventory" is a table with small covers, format,
// condition and what each copy cost (handy for insurance); "gallery" is
// a grid of covers. Both start with a cover page and end with totals.

import type { Item } from '../types'
import {
  getBookFormatLabel, getOwnershipLabel, getVinylConditionLabel, MEDIA_OWNERSHIP_OPTIONS,
  thumbSrc, WATCH_LOCATION_OPTIONS,
} from '../types'
import { CATEGORIES } from '../categories'
import { locale, plural, t } from '../i18n'
import { peopleOf } from './itemStatus'

export type CatalogFilter = 'all' | 'owned' | 'physical'
export type CatalogLayout = 'inventory' | 'gallery'

const PHYSICAL_BOOK = new Set(['paperback', 'hardcover'])

/** A physical copy: on a shelf, not a file or a stream. */
export function isPhysicalCopy(it: Item): boolean {
  return it.mediaOwnership === 'physical' || it.mediaOwnership === 'both'
    || PHYSICAL_BOOK.has(it.bookFormat ?? '') || it.watchedWhere === 'physical' || !!it.vinylCondition
}

/** Something you own, physical or digital, or have bought. */
export function isOwned(it: Item): boolean {
  return isPhysicalCopy(it) || it.ownership === 'owned' || it.mediaOwnership === 'digital'
    || (it.purchases?.length ?? 0) > 0
}

export function catalogItems(items: Item[], filter: CatalogFilter): Item[] {
  const keep = filter === 'physical' ? isPhysicalCopy : filter === 'owned' ? isOwned : () => true
  return items.filter(keep).sort((a, b) =>
    (CATEGORIES.findIndex((c) => c.id === a.categoryId) - CATEGORIES.findIndex((c) => c.id === b.categoryId))
    || a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true }))
}

/** A typed price as a number: "1.299,99", "1,299.99", "12,5" and "$40" all work. */
export function amount(price?: string): number {
  const s = (price ?? '').replace(/[^\d.,]/g, '')
  const sep = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','))
  const decimal = sep >= 0 && s.length - sep - 1 <= 2
  const n = decimal ? Number(`${s.slice(0, sep).replace(/[.,]/g, '')}.${s.slice(sep + 1)}`) : Number(s.replace(/[.,]/g, ''))
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** What was paid, added up per currency ("" when none was given). */
export function totalsByCurrency(items: Item[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const it of items) for (const p of it.purchases ?? []) {
    const n = amount(p.price)
    const cur = p.currency?.trim().toUpperCase() ?? ''
    if (n) totals.set(cur, (totals.get(cur) ?? 0) + n)
  }
  return totals
}

const money = (n: number, currency: string) => {
  if (/^[A-Z]{3}$/.test(currency)) {
    try { return n.toLocaleString(locale(), { style: 'currency', currency }) } catch { /* unknown code */ }
  }
  return `${n.toLocaleString(locale(), { maximumFractionDigits: 2 })}${currency ? ` ${currency}` : ''}`
}

/** Platform, format and condition, in a few words. */
export function formatOf(it: Item): string {
  return [
    (it.platforms ?? []).join(', '),
    getBookFormatLabel(it.bookFormat),
    it.mediaOwnership && it.mediaOwnership !== 'neither' ? MEDIA_OWNERSHIP_OPTIONS.find((o) => o.value === it.mediaOwnership)?.label : '',
    it.watchedWhere === 'physical' ? WATCH_LOCATION_OPTIONS.find((o) => o.value === 'physical')?.label : '',
    it.vinylCondition ? getVinylConditionLabel(it.vinylCondition) : '',
    it.ownership && it.ownership !== 'owned' ? getOwnershipLabel(it.ownership) : '',
  ].filter(Boolean).join(' · ')
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const dateText = (iso?: string) => (/^\d{4}-\d{2}-\d{2}/.test(iso ?? '')
  ? new Date(`${iso!.slice(0, 10)}T12:00:00`).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })
  : '')
const yearOf = (it: Item) => it.releaseYear ?? it.releaseDate?.slice(0, 4) ?? ''
const libraryOf = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id

function coverImg(it: Item, width: number): string {
  const src = thumbSrc(it.cover, width)
  return src
    ? `<img src="${esc(src)}" alt="">`
    : `<span class="blank">${esc((it.title || '?').charAt(0).toUpperCase())}</span>`
}

function inventoryRows(items: Item[]): string {
  return items.map((it) => {
    const bought = it.purchases ?? []
    const when = bought.map((p) => [dateText(p.date), p.storeLabel].filter(Boolean).join(' · ')).filter(Boolean).join('<br>')
    const paid = bought.filter((p) => amount(p.price)).map((p) => esc(money(amount(p.price), p.currency?.trim().toUpperCase() ?? ''))).join('<br>')
    const sub = [yearOf(it), peopleOf(it).slice(0, 2).join(', ')].filter(Boolean).join(' · ')
    return `<tr>
      <td class="c">${coverImg(it, 120)}</td>
      <td><b>${esc(it.title)}</b>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</td>
      <td>${esc(formatOf(it))}</td>
      <td>${when}</td>
      <td class="num">${paid}</td>
    </tr>`
  }).join('')
}

function section(label: string, items: Item[], layout: CatalogLayout): string {
  const head = `<h2>${esc(label)} <span>${esc(plural(items.length, '{n} title', '{n} titles'))}</span></h2>`
  if (layout === 'gallery') {
    return `<section>${head}<div class="grid">${items.map((it) => `
      <figure>${coverImg(it, 320)}<figcaption><b>${esc(it.title)}</b>${yearOf(it) ? `<span>${esc(String(yearOf(it)))}</span>` : ''}</figcaption></figure>`).join('')}
    </div></section>`
  }
  return `<section>${head}<table>
    <thead><tr><th></th><th>${esc(t('Title'))}</th><th>${esc(t('Format'))}</th><th>${esc(t('Bought'))}</th><th class="num">${esc(t('Paid'))}</th></tr></thead>
    <tbody>${inventoryRows(items)}</tbody></table></section>`
}

const CSS = `
@page { size: A4; margin: 14mm 12mm; }
* { box-sizing: border-box; }
body { font-family: "Inter", "Segoe UI", system-ui, sans-serif; color: #1d1d22; font-size: 10pt; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.cover { height: 250mm; display: flex; flex-direction: column; justify-content: center; page-break-after: always; break-after: page; }
.cover h1 { font-size: 34pt; margin: 0 0 6mm; }
.cover p { margin: 1.5mm 0; color: #55555f; font-size: 12pt; }
.cover .brand { margin-top: 16mm; font-weight: 600; color: #8a6d12; }
h2 { font-size: 15pt; margin: 0 0 4mm; padding-bottom: 2mm; border-bottom: 1.5pt solid #c9a227; break-after: avoid; }
h2 span { font-size: 9.5pt; font-weight: 400; color: #6b6b76; margin-left: 2mm; }
section { margin-bottom: 9mm; }
section + section { break-before: page; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th:nth-child(1) { width: 14mm; } th:nth-child(2) { width: 40%; } th:nth-child(3) { width: 22%; } th:nth-child(4) { width: 22%; }
td { overflow-wrap: anywhere; }
thead { display: table-header-group; }
th { text-align: left; font-size: 8pt; text-transform: uppercase; letter-spacing: .04em; color: #6b6b76; padding: 0 2mm 1.5mm; border-bottom: .5pt solid #ccc; }
td { padding: 1.8mm 2mm; border-bottom: .5pt solid #e4e4ea; vertical-align: top; }
tr { break-inside: avoid; }
td.c { width: 14mm; padding-left: 0; }
td.c img, td.c .blank { width: 12mm; height: 16mm; object-fit: cover; border-radius: 1mm; display: block; }
.num { text-align: right; white-space: nowrap; }
.sub { color: #6b6b76; font-size: 8.5pt; margin-top: .6mm; }
.blank { display: flex !important; align-items: center; justify-content: center; background: #ececf1; color: #9a9aa6; font-weight: 600; }
.grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5mm 4mm; }
figure { margin: 0; break-inside: avoid; }
figure img, figure .blank { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 1.5mm; display: block; font-size: 20pt; }
figcaption { margin-top: 1.5mm; font-size: 8.5pt; line-height: 1.25; }
figcaption b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
figcaption span { color: #6b6b76; }
.totals { break-before: avoid; margin-top: 6mm; padding: 4mm 5mm; background: #f4f4f7; border-radius: 2mm; }
.totals h3 { margin: 0 0 2mm; font-size: 11pt; }
.totals p { margin: 1mm 0; }
`

export interface CatalogOptions { title: string; layout: CatalogLayout; scopeLabel: string; now?: Date }

/** The whole printable document. */
export function buildCatalogHtml(items: Item[], opts: CatalogOptions): string {
  const now = opts.now ?? new Date()
  const groups = CATEGORIES.map((c) => [c.id, items.filter((i) => i.categoryId === c.id)] as const).filter(([, xs]) => xs.length)
  const totals = totalsByCurrency(items)
  const paid = [...totals].map(([cur, n]) => money(n, cur)).join(' + ')
  const summary = [
    `<p>${esc(plural(items.length, '{n} title', '{n} titles'))}</p>`,
    ...groups.map(([id, xs]) => `<p>${esc(libraryOf(id))}: ${xs.length}</p>`),
    paid ? `<p>${esc(t('Paid in total: {amount}', { amount: paid }))}</p>` : '',
  ].join('')
  return `<!doctype html><html lang="${esc(locale())}"><head><meta charset="utf-8"><title>${esc(opts.title)}</title><style>${CSS}</style></head><body>
<div class="cover">
  <h1>${esc(opts.title)}</h1>
  <p>${esc(opts.scopeLabel)}</p>
  <p>${esc(t('As of {date}', { date: now.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }) }))}</p>
  ${summary}
  <p class="brand">Omnio</p>
</div>
${groups.map(([id, xs]) => section(libraryOf(id), xs, opts.layout)).join('\n')}
${paid ? `<div class="totals"><h3>${esc(t('Totals'))}</h3><p>${esc(plural(items.length, '{n} title', '{n} titles'))}</p><p>${esc(t('Paid in total: {amount}', { amount: paid }))}</p></div>` : ''}
</body></html>`
}
