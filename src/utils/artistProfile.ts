// Fills an artist profile. English Wikipedia comes first (infobox and
// "Band members" section, see wikipediaArtist.ts); MusicBrainz (line-up
// with periods and instruments, years active, genres) and Wikidata
// (labels, origin, which members have died) fill what it lacks.
// Fetching goes through Rust (handlers/fetchers.rs); everything here past
// the IPC calls is plain data shaping.

import type { BandMember, BandStatus, MemberStint } from '../types'
import { parseArtistArticle, type Period, type WikiArtist, type WikiMember } from './wikipediaArtist'

export interface MbArtistHit {
  id: string
  name: string
  type?: string
  country?: string
  disambiguation?: string
  score?: number
  'life-span'?: { begin?: string | null; end?: string | null; ended?: boolean | null }
  area?: { name?: string }
}

interface MbRelation {
  type: string
  direction?: string
  'target-type'?: string
  begin?: string | null
  end?: string | null
  ended?: boolean
  attributes?: string[]
  artist?: { id: string; name: string }
  label?: { name: string }
  url?: { resource: string }
}

export interface MbArtist extends MbArtistHit {
  'begin-area'?: { name?: string } | null
  genres?: { name: string; count?: number }[]
  relations?: MbRelation[]
}

type WdValue = { id?: string; time?: string }
type WdClaim = { mainsnak?: { datavalue?: { value?: WdValue | string } } }
export interface WdEntity {
  labels?: Record<string, { value: string }>
  sitelinks?: Record<string, { title: string }>
  claims?: Record<string, WdClaim[]>
}

export interface ArtistProfile {
  origin?: string
  bandStatus?: BandStatus
  activeFrom?: string
  activeTo?: string
  genres?: string[]
  labels?: string[]
  members?: BandMember[]
}

const year = (d?: string | null): string => (d && /^\d{4}/.test(d) ? d.slice(0, 4) : '')

// MusicBrainz instrument names → the role names the member editor
// suggests. Anything else keeps its own name, capitalized.
const ROLE_MAP: Record<string, string> = {
  'vocals': 'Vocals', 'lead vocals': 'Lead Vocals', 'background vocals': 'Backing Vocals',
  'guitar': 'Guitar', 'electric guitar': 'Guitar', 'lead guitar': 'Lead Guitar', 'rhythm guitar': 'Rhythm Guitar',
  'acoustic guitar': 'Acoustic Guitar', 'bass guitar': 'Bass', 'electric bass guitar': 'Bass', 'bass': 'Bass',
  'double bass': 'Bass', 'drums': 'Drums', 'drums (drum set)': 'Drums', 'drum set': 'Drums', 'percussion': 'Percussion',
  'keyboard': 'Keyboard', 'keyboards': 'Keyboard', 'piano': 'Piano', 'organ': 'Organ', 'hammond organ': 'Organ',
  'synthesizer': 'Synth', 'turntables': 'Turntables', 'saxophone': 'Saxophone', 'tenor saxophone': 'Saxophone',
  'guitars': 'Guitar', 'synthesizers': 'Synth', 'synths': 'Synth', 'rap vocals': 'Rap', 'rap': 'Rap', 'sampler': 'Sample', 'samples': 'Sample',
  'backing vocals': 'Backing Vocals', 'lead vocal': 'Lead Vocals', 'vocal': 'Vocals', 'drum': 'Drums', 'keys': 'Keyboard', 'electric bass': 'Bass',
  'alto saxophone': 'Saxophone', 'trumpet': 'Trumpet', 'trombone': 'Trombone', 'violin': 'Violin', 'cello': 'Cello', 'flute': 'Flute',
}
// Relation attributes that describe the membership, not an instrument.
const NOT_ROLES = new Set(['original', 'additional', 'guest', 'minor', 'founding', 'eponymous', 'solo', 'instrument'])

export function mapRole(attr: string): string | null {
  const a = attr.trim().toLowerCase()
  if (!a || NOT_ROLES.has(a)) return null
  return ROLE_MAP[a] ?? a.replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase())
}

function roles(attrs: string[] | undefined): string[] {
  const out: string[] = []
  for (const a of attrs ?? []) {
    const r = mapRole(a)
    if (r && !out.includes(r)) out.push(r)
  }
  // The main instrument reads first: "Guitar, Backing Vocals".
  return out.sort((a, b) => Number(a === 'Backing Vocals') - Number(b === 'Backing Vocals'))
}

const nameKey = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')

/**
 * The line-up from a group's "member of band" relations. A member listed
 * more than once (left and came back, or changed instrument) gets the
 * first period as the main one and the rest as stints.
 */
export function membersFromRelations(relations: MbRelation[], deceased: Set<string> = new Set()): BandMember[] {
  const byArtist = new Map<string, { name: string; rels: MbRelation[] }>()
  for (const r of relations) {
    if (r.type !== 'member of band' || r.direction !== 'backward' || !r.artist) continue
    const entry = byArtist.get(r.artist.id) ?? { name: r.artist.name, rels: [] }
    entry.rels.push(r)
    byArtist.set(r.artist.id, entry)
  }
  const members: BandMember[] = []
  for (const { name, rels } of byArtist.values()) {
    rels.sort((a, b) => (a.begin ?? '9999').localeCompare(b.begin ?? '9999'))
    const current = rels.some((r) => !r.ended)
    const [first, ...rest] = rels
    const stints: MemberStint[] = rest.map((r) => ({
      id: crypto.randomUUID(),
      roles: roles(r.attributes),
      from: year(r.begin) || undefined,
      to: r.ended ? year(r.end) || undefined : undefined,
    }))
    const lastEnded = rels[rels.length - 1]
    members.push({
      id: crypto.randomUUID(),
      name,
      roles: roles(first.attributes),
      membership: current ? 'current' : 'former',
      joinedIn: year(first.begin) || undefined,
      // With extra stints the main period ends when the first one did.
      leftIn: (rest.length > 0 ? (first.ended ? year(first.end) : '') : (current ? '' : year(lastEnded.end))) || undefined,
      deceased: deceased.has(nameKey(name)) || undefined,
      stints: stints.length > 0 ? stints : undefined,
    })
  }
  // Current members first, then by when they joined.
  return members.sort((a, b) => {
    const fa = a.membership === 'former' ? 1 : 0
    const fb = b.membership === 'former' ? 1 : 0
    return fa - fb || (a.joinedIn ?? '9999').localeCompare(b.joinedIn ?? '9999')
  })
}

export function genresFrom(mb: MbArtist): string[] {
  return [...(mb.genres ?? [])]
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
    .map((g) => g.name.trim())
    .filter(Boolean)
    .slice(0, 8)
}

export function wikidataIdFrom(mb: MbArtist): string | undefined {
  for (const r of mb.relations ?? []) {
    const m = r.type === 'wikidata' ? /\/(Q\d+)$/.exec(r.url?.resource ?? '') : null
    if (m) return m[1]
  }
  return undefined
}

function claimIds(e: WdEntity | undefined, prop: string): string[] {
  return (e?.claims?.[prop] ?? [])
    .map((c) => c.mainsnak?.datavalue?.value)
    .map((v) => (typeof v === 'object' && v?.id ? v.id : ''))
    .filter(Boolean)
}

function claimYear(e: WdEntity | undefined, prop: string): string {
  for (const c of e?.claims?.[prop] ?? []) {
    const v = c.mainsnak?.datavalue?.value
    const m = typeof v === 'object' && v?.time ? /^[+-](\d{4})/.exec(v.time) : null
    if (m) return m[1]
  }
  return ''
}

export function labelOf(e: WdEntity | undefined, languages: string[]): string {
  for (const l of languages) {
    const v = e?.labels?.[l]?.value
    if (v) return v
  }
  const any = e?.labels ? Object.values(e.labels)[0]?.value : undefined
  return any ?? ''
}

/** "Los Angeles, Estados Unidos" — place, then country when it adds something. */
export function joinOrigin(place: string, country: string): string {
  if (!place) return country
  if (!country || place.toLowerCase().includes(country.toLowerCase())) return place
  return `${place}, ${country}`
}

/** Wikidata properties the profile reads, per artist kind. */
const WD = {
  label: 'P264', genre: 'P136', formedIn: 'P740', country: 'P495', inception: 'P571', dissolved: 'P576',
  hasPart: 'P527', birthPlace: 'P19', citizenship: 'P27', workStart: 'P2031', workEnd: 'P2032', died: 'P570',
}

const thisYear = () => String(new Date().getFullYear())
const periodKey = (p: Period) => `${p.from}-${p.to}`

/**
 * A member from the Wikipedia list: each distinct period becomes a tenure
 * with the roles played in it; the first is the main one, the rest are
 * stints. Members listed without years borrow them from MusicBrainz.
 */
export function memberFromWiki(w: WikiMember, mbMember: BandMember | undefined, deceased: Set<string>, bandFrom?: string): BandMember {
  const byPeriod = new Map<string, { period: Period; roles: string[] }>()
  const undated: string[] = []
  for (const seg of w.segments) {
    const roles = seg.roles.map(mapRole).filter((r): r is string => !!r)
    if (seg.periods.length === 0) { undated.push(...roles); continue }
    for (const p of seg.periods) {
      const entry = byPeriod.get(periodKey(p)) ?? { period: p, roles: [] }
      for (const r of roles) if (!entry.roles.includes(r)) entry.roles.push(r)
      byPeriod.set(periodKey(p), entry)
    }
  }
  // Overlapping periods are one tenure: "guitar 1996–2017" and
  // "keyboards 2007–2017" make 1996–2017 with both.
  const end = (p: Period) => p.to || '9999'
  const tenures: { period: Period; roles: string[] }[] = []
  for (const item of [...byPeriod.values()].sort((a, b) => a.period.from.localeCompare(b.period.from))) {
    const last = tenures[tenures.length - 1]
    if (last && item.period.from <= end(last.period)) {
      if (end(item.period) > end(last.period)) last.period = { from: last.period.from, to: item.period.to }
      for (const r of item.roles) if (!last.roles.includes(r)) last.roles.push(r)
    } else tenures.push({ period: { ...item.period }, roles: [...item.roles] })
  }
  for (const tn of tenures) for (const r of undated) if (!tn.roles.includes(r)) tn.roles.push(r)
  const tidy = (roles: string[]) => roles.sort((a, b) => Number(a === 'Backing Vocals') - Number(b === 'Backing Vocals'))
  const isDeceased = w.deceased || deceased.has(nameKey(w.name)) || (w.link ? deceased.has(nameKey(w.link)) : false) || !!mbMember?.deceased

  if (tenures.length === 0) {
    // No years on Wikipedia: MusicBrainz's when it has them; a current
    // member of a band whose page gives no years at all is taken as
    // there from the start.
    const dated = mbMember?.joinedIn ? mbMember : undefined
    return {
      id: crypto.randomUUID(),
      name: w.name,
      roles: undated.length ? tidy([...new Set(undated)]) : mbMember?.roles ?? [],
      membership: w.status,
      joinedIn: dated?.joinedIn ?? (w.status === 'current' ? bandFrom : undefined),
      leftIn: dated?.leftIn,
      deceased: isDeceased || undefined,
      stints: dated?.stints?.filter((st) => st.from),
    }
  }
  // A one-year period that is this year is still going.
  const ongoing = (p: Period) => p.to === '' || (p.from === p.to && p.to === thisYear() && !w.status.startsWith('former'))
  const [first, ...rest] = tenures
  return {
    id: crypto.randomUUID(),
    name: w.name,
    roles: tidy(first.roles),
    membership: w.status,
    joinedIn: first.period.from,
    leftIn: ongoing(first.period) ? undefined : first.period.to,
    deceased: isDeceased || undefined,
    stints: rest.length ? rest.map((tn) => ({
      id: crypto.randomUUID(),
      roles: tidy(tn.roles),
      from: tn.period.from,
      to: ongoing(tn.period) ? undefined : tn.period.to,
      touring: w.status.endsWith('touring') || undefined,
    })) : undefined,
  }
}

/** Puts the profile together from what the sources returned. Wikipedia
 *  wins where it has the field; MusicBrainz and Wikidata fill the gaps. */
export function buildArtistProfile(
  mb: MbArtist,
  wd: { entity?: WdEntity; refs: Record<string, WdEntity>; members: Record<string, WdEntity> },
  languages: string[],
  wiki?: WikiArtist,
): ArtistProfile {
  const base = buildFromDatabases(mb, wd, languages)
  if (!wiki) return base
  const isPerson = mb.type === 'Person'
  const out: ArtistProfile = { ...base }
  if (wiki.origin) out.origin = wiki.origin
  if (wiki.genres.length) out.genres = wiki.genres.slice(0, 8)
  if (wiki.labels.length) out.labels = wiki.labels.slice(0, 10)
  if (wiki.periods.length) {
    // A reunion dated this year is still going.
    const sorted = [...wiki.periods]
      .map((p) => (p.from === p.to && p.to === thisYear() ? { from: p.from, to: '' } : p))
      .sort((a, b) => a.from.localeCompare(b.from))
    const last = sorted.reduce((acc, p) => (p.to === '' || (acc.to !== '' && p.to > acc.to) ? p : acc))
    out.activeFrom = sorted[0].from
    out.activeTo = last.to || undefined
    if (!isPerson) out.bandStatus = last.to === '' ? 'active' : 'disbanded'
    else if (last.to === '') out.bandStatus = 'active'
  }
  if (!isPerson && wiki.members.length) {
    const deceased = new Set<string>()
    for (const m of base.members ?? []) if (m.deceased) deceased.add(nameKey(m.name))
    for (const m of Object.values(wd.members)) {
      if (claimYear(m, WD.died)) for (const l of Object.values(m.labels ?? {})) deceased.add(nameKey(l.value))
    }
    const mbByName = new Map((base.members ?? []).map((m) => [nameKey(m.name), m]))
    out.members = wiki.members.map((w) => memberFromWiki(w, mbByName.get(nameKey(w.name)) ?? (w.link ? mbByName.get(nameKey(w.link)) : undefined), deceased, out.activeFrom))
  }
  return out
}

function buildFromDatabases(
  mb: MbArtist,
  wd: { entity?: WdEntity; refs: Record<string, WdEntity>; members: Record<string, WdEntity> },
  languages: string[],
): ArtistProfile {
  const isPerson = mb.type === 'Person'
  const e = wd.entity
  const label = (id: string) => labelOf(wd.refs[id], languages)

  const deceased = new Set<string>()
  for (const m of Object.values(wd.members)) {
    if (claimYear(m, WD.died)) for (const l of Object.values(m.labels ?? {})) deceased.add(nameKey(l.value))
  }

  const place = label(claimIds(e, isPerson ? WD.birthPlace : WD.formedIn)[0] ?? '') || mb['begin-area']?.name || ''
  const country = label(claimIds(e, isPerson ? WD.citizenship : WD.country)[0] ?? '') || (mb.area?.name !== place ? mb.area?.name ?? '' : '')
  const origin = joinOrigin(place, country)

  const span = mb['life-span']
  const activeFrom = isPerson ? claimYear(e, WD.workStart) : (year(span?.begin) || claimYear(e, WD.inception))
  const activeTo = isPerson ? claimYear(e, WD.workEnd) : (span?.ended ? year(span?.end) || claimYear(e, WD.dissolved) : '')
  let bandStatus: BandStatus | undefined
  if (!isPerson) bandStatus = span?.ended || claimYear(e, WD.dissolved) ? 'disbanded' : 'active'
  else if (!activeTo && !claimYear(e, WD.died)) bandStatus = 'active'

  const labels = claimIds(e, WD.label).map(label).filter(Boolean)
  if (labels.length === 0) {
    for (const r of mb.relations ?? []) if (r.label?.name && !labels.includes(r.label.name)) labels.push(r.label.name)
  }
  let genres = genresFrom(mb)
  if (genres.length === 0) genres = claimIds(e, WD.genre).map(label).filter(Boolean)
  const members = isPerson ? [] : membersFromRelations(mb.relations ?? [], deceased)

  return {
    origin: origin || undefined,
    bandStatus,
    activeFrom: activeFrom || undefined,
    activeTo: activeTo || undefined,
    genres: genres.length ? genres : undefined,
    labels: labels.length ? labels.slice(0, 10) : undefined,
    members: members.length ? members : undefined,
  }
}

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string }

async function call<T>(channel: string, ...args: unknown[]): Promise<T> {
  const r = await window.ipcRenderer.invoke(channel, ...args) as Envelope<T>
  if (!r || !r.ok) throw new Error(r && !r.ok ? r.error : 'request failed')
  return r.data
}

export const searchArtists = (term: string) => call<MbArtistHit[]>('mb:artist-search', term)

/** Looks the artist up on both sources and builds the profile. */
export async function fetchArtistProfile(mbid: string, uiLanguage: string): Promise<ArtistProfile> {
  const mb = await call<MbArtist>('mb:artist', mbid)
  const languages = Array.from(new Set([uiLanguage, 'en']))
  const qid = wikidataIdFrom(mb)
  const wd: { entity?: WdEntity; refs: Record<string, WdEntity>; members: Record<string, WdEntity> } = { refs: {}, members: {} }
  if (qid) {
    try {
      const main = await call<Record<string, WdEntity>>('wikidata:entities', [qid], 'claims|sitelinks', languages.join('|'))
      wd.entity = main[qid]
      const refIds = [WD.label, WD.genre, WD.formedIn, WD.country, WD.birthPlace, WD.citizenship].flatMap((p) => claimIds(wd.entity, p))
      if (refIds.length) wd.refs = await call('wikidata:entities', Array.from(new Set(refIds)), 'labels', languages.join('|'))
      const memberIds = claimIds(wd.entity, WD.hasPart)
      if (memberIds.length && mb.type !== 'Person') wd.members = await call('wikidata:entities', memberIds, 'labels|claims', languages.join('|'))
    } catch {
      // Wikidata only adds detail: the MusicBrainz part still fills the profile.
    }
  }
  // English Wikipedia: the article Wikidata links to, else one named
  // like the artist if it is about a musician.
  let wiki: WikiArtist | undefined
  const title = wd.entity?.sitelinks?.enwiki?.title
  try {
    const page = await call<{ wikitext?: string }>('wikipedia:wikitext', title ?? mb.name)
    const text = page.wikitext ?? ''
    if (title || /\{\{\s*Infobox (?:musical artist|band)/i.test(text)) wiki = parseArtistArticle(text)
  } catch {
    // No article: the databases still fill the profile.
  }
  return buildArtistProfile(mb, wd, languages, wiki)
}
