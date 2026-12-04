// Markdown vault: one note per item, one folder per library, ready to
// open as an Obsidian vault. Each note has YAML properties (library,
// status, rating, dates, people, tags, cover), then the cover, your
// review, notes, the description and wikilinks to related items.

import type { Item } from '../types'
import {
  getAnimeStatus, getBookStatus, getGameStatus, getMangaStatus, getSeriesStatus,
  getRelationLabel, VN_STATUS_OPTIONS,
} from '../types'
import { CATEGORIES } from '../categories'

const BAD = /[<>:"/\\|?*#^[\]\p{Cc}]/gu

/** A file or folder name Windows, macOS and Obsidian links all accept. */
export function safeName(s: string): string {
  const clean = s.replace(BAD, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 120).trim()
  return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(clean) ? `${clean}_` : clean || 'Untitled'
}

const yaml = (v: string) => JSON.stringify(v)
const day = (iso?: string) => (/^\d{4}-\d{2}-\d{2}/.test(iso ?? '') ? iso!.slice(0, 10) : '')

function statusOf(it: Item): string {
  if (it.gameStatus) return getGameStatus(it.gameStatus).label
  if (it.watchStatus) return getAnimeStatus(it.watchStatus).label
  if (it.seriesStatus) return getSeriesStatus(it.seriesStatus).label
  if (it.mangaStatus) return getMangaStatus(it.mangaStatus).label
  if (it.bookStatus) return getBookStatus(it.bookStatus).label
  if (it.visualNovelStatus) return VN_STATUS_OPTIONS.find((o) => o.value === it.visualNovelStatus)?.label ?? ''
  return ''
}

const peopleOf = (it: Item) => [...new Set([
  ...(it.authors ?? []), ...(it.directors ?? []), ...(it.devs ?? []), ...(it.studios ?? []),
  ...(it.artist ? [it.artist] : []),
].map((p) => p.trim()).filter(Boolean))]

const reviewOf = (it: Item) => it.gameReview ?? it.movieReview ?? it.seriesReview ?? it.animeReview ?? it.mangaReview ?? it.bookReview ?? it.vnReview ?? it.musicReview
const descriptionOf = (it: Item) => it.description ?? it.movieDescription ?? it.seriesDescription ?? it.animeDescription ?? it.mangaDescription ?? it.vnDescription

function coverLink(cover?: string): string {
  if (!cover) return ''
  if (/^https?:/i.test(cover)) return cover
  if (/^(data|blob):/i.test(cover)) return ''
  const bare = cover.replace(/^omnio-asset:\/*/i, '')
  return `../assets/${bare.split('/').map(encodeURIComponent).join('/')}`
}

/** Path inside the vault ("Library/Title (Year).md") for every item, unique per folder. */
function notePaths(items: Item[]): Map<string, string> {
  const paths = new Map<string, string>()
  const taken = new Set<string>()
  for (const it of items) {
    const folder = safeName(CATEGORIES.find((c) => c.id === it.categoryId)?.label ?? it.categoryId)
    const year = it.releaseYear ?? it.releaseDate?.slice(0, 4)
    const base = safeName(year ? `${it.title} (${year})` : it.title)
    let name = base
    for (let n = 2; taken.has(`${folder}/${name}`.toLowerCase()); n++) name = `${base} ${n}`
    taken.add(`${folder}/${name}`.toLowerCase())
    paths.set(it.id, `${folder}/${name}`)
  }
  return paths
}

function note(it: Item, paths: Map<string, string>, byId: Map<string, Item>): string {
  const library = CATEGORIES.find((c) => c.id === it.categoryId)?.label ?? it.categoryId
  const props: string[] = [`title: ${yaml(it.title)}`, `library: ${yaml(library)}`]
  const status = statusOf(it)
  if (status) props.push(`status: ${yaml(status)}`)
  if (it.rating) props.push(`rating: ${it.rating}`)
  const year = it.releaseYear ?? it.releaseDate?.slice(0, 4)
  if (year) props.push(`year: ${yaml(String(year))}`)
  if (day(it.startDate)) props.push(`started: ${day(it.startDate)}`)
  if (day(it.finishedAt)) props.push(`finished: ${day(it.finishedAt)}`)
  const list = (key: string, values: string[]) => {
    if (values.length) props.push(`${key}:`, ...values.map((v) => `  - ${yaml(v)}`))
  }
  list('people', peopleOf(it))
  list('aliases', (it.alternativeTitles ?? []).filter(Boolean))
  list('tags', (it.tags ?? []).map((t) => t.trim().replace(/\s+/g, '-').replace(/[^\p{L}\p{N}_/-]/gu, '')).filter(Boolean))
  if (it.franchise) props.push(`franchise: ${yaml(it.franchise)}`)
  if (it.saga) props.push(`saga: ${yaml(it.saga)}`)
  const cover = coverLink(it.cover)
  if (cover) props.push(`cover: ${yaml(cover)}`)

  const body: string[] = [`# ${it.title}`, '']
  if (cover) body.push(`![${it.title.replace(/[[\]]/g, '')}](${cover})`, '')
  const section = (heading: string, text?: string) => {
    if (text?.trim()) body.push(`## ${heading}`, '', text.trim(), '')
  }
  section('Review', reviewOf(it))
  section('Notes', it.notes)
  section('Description', descriptionOf(it))
  const related = (it.relatedItems ?? [])
    .filter((r) => paths.has(r.itemId))
    .map((r) => `- ${getRelationLabel(r.relation)}: [[${paths.get(r.itemId)}|${byId.get(r.itemId)!.title.replace(/[[\]|]/g, '')}]]`)
  if (related.length) body.push('## Related', '', ...related, '')

  return ['---', ...props, '---', '', ...body].join('\n')
}

/** Every note keyed by its path inside the vault, plus an index note at the root. */
export function buildMarkdownVault(items: Item[], title: string): Record<string, string> {
  const paths = notePaths(items)
  const byId = new Map(items.map((i) => [i.id, i]))
  const files: Record<string, string> = {}
  for (const it of items) files[`${paths.get(it.id)}.md`] = note(it, paths, byId)
  const libraries = CATEGORIES.filter((c) => items.some((i) => i.categoryId === c.id))
  files[`${safeName(title)}.md`] = [
    `# ${title}`, '',
    ...libraries.map((c) => `- ${c.label}: ${items.filter((i) => i.categoryId === c.id).length}`),
    '',
  ].join('\n')
  return files
}
