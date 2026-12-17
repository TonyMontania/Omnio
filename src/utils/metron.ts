import type { Item } from '../types'
import type { PublicationStatus } from '../types/entities'

export interface MetronAuth { metronUser?: string; metronPassword?: string }

export const metronReady = (s: MetronAuth) => !!(s.metronUser?.trim() && s.metronPassword)

export function metronGet<T>(auth: MetronAuth, path: string, pages = 1): Promise<T> {
  return window.ipcRenderer.invoke('metron:get', auth.metronUser ?? '', auth.metronPassword ?? '', path, pages) as Promise<T>
}

const q = (params: Record<string, string | number>) => new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString()

export interface MetronList<T> { count?: number; results?: T[] }
export interface MetronSeriesHit { id: number; series?: string; year_began?: number; issue_count?: number; volume?: number }
export interface MetronNamed { id?: number; name?: string }
export interface MetronSeries {
  id: number; name?: string; volume?: number; year_began?: number; year_end?: number | null
  status?: string; desc?: string; issue_count?: number
  publisher?: MetronNamed; imprint?: MetronNamed | null; genres?: MetronNamed[]; series_type?: MetronNamed
}
export interface MetronIssueHit {
  id: number; number?: string; issue?: string; image?: string | null
  cover_date?: string; store_date?: string | null
  series?: { name?: string; volume?: number; year_began?: number; id?: number }
}
export interface MetronIssue extends MetronIssueHit {
  desc?: string
  credits?: { creator?: string; role?: MetronNamed[] }[]
  arcs?: MetronNamed[]
  publisher?: MetronNamed
}

export const searchSeries = (auth: MetronAuth, name: string) => metronGet<MetronList<MetronSeriesHit>>(auth, `series/?${q({ name })}`)
export const getSeries = (auth: MetronAuth, id: number) => metronGet<MetronSeries>(auth, `series/${id}/`)
export const firstIssues = (auth: MetronAuth, seriesId: number) => metronGet<MetronList<MetronIssueHit>>(auth, `issue/?${q({ series_id: seriesId })}`)
export const getIssue = (auth: MetronAuth, id: number) => metronGet<MetronIssue>(auth, `issue/${id}/`)

const STATUS: Record<string, PublicationStatus> = { ongoing: 'publishing', completed: 'finished', cancelled: 'cancelled', hiatus: 'hiatus' }

export function creators(issue?: MetronIssue): { writers: string[]; artists: string[] } {
  const writers = new Set<string>()
  const artists = new Set<string>()
  for (const c of issue?.credits ?? []) {
    if (!c.creator) continue
    const roles = (c.role ?? []).map((r) => (r.name ?? '').toLowerCase()).join(' ')
    if (/writer|story|plot|script/.test(roles)) writers.add(c.creator)
    if (/artist|penciller|penciler|inker|colorist|cover/.test(roles)) artists.add(c.creator)
  }
  return { writers: [...writers], artists: [...artists] }
}

export function seriesPatch(s: MetronSeries, first?: MetronIssue): Partial<Item> {
  const { writers, artists } = creators(first)
  const patch: Partial<Item> = {
    title: s.name,
    mangaDescription: s.desc?.trim() || undefined,
    releaseYear: s.year_began ? String(s.year_began) : undefined,
    totalChapters: s.issue_count ? String(s.issue_count) : undefined,
    pubStatus: STATUS[(s.status ?? '').toLowerCase()],
    magazine: s.imprint?.name || s.publisher?.name,
    genres: s.genres?.map((g) => g.name).filter((g): g is string => !!g),
    authors: writers.length ? writers : undefined,
    mangaArtists: artists.length ? artists : undefined,
    metronId: s.id,
  } as Partial<Item>
  return Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))) as Partial<Item>
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function weekOf(day: Date): { from: string; to: string; wednesday: string } {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate() - day.getDay())
  const at = (n: number) => iso(new Date(start.getFullYear(), start.getMonth(), start.getDate() + n))
  return { from: at(0), to: at(6), wednesday: at(3) }
}

export function followedSeries<T extends { categoryId: string; metronId?: number; mangaStatus?: string }>(items: T[]): T[] {
  return items.filter((i) => i.categoryId === 'comics_west' && i.metronId && i.mangaStatus !== 'completed' && i.mangaStatus !== 'dropped')
}

export const weekIssues = (auth: MetronAuth, seriesId: number, week: { from: string; to: string }) =>
  metronGet<MetronList<MetronIssueHit>>(auth, `issue/?${q({ series_id: seriesId, store_date_range_after: week.from, store_date_range_before: week.to })}`)

export interface MetronArcHit { id: number; name?: string }
export const searchArcs = (auth: MetronAuth, name: string) => metronGet<MetronList<MetronArcHit>>(auth, `arc/?${q({ name })}`)
export const arcIssues = (auth: MetronAuth, id: number) => metronGet<MetronList<MetronIssueHit>>(auth, `arc/${id}/issue_list/`, 20)
