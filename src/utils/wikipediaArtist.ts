// Reads an artist's English Wikipedia article (wikitext): the infobox
// (origin, genres, years active, labels, current and past members) and
// the "Band members" section, where each line names the member, their
// instruments and the years they played them:
//
//   * [[Gustavo Cerati]] – lead vocals, guitars <small>(1982–1997, 2007, died 2014)</small>
//   * [[Brad Delson]] – lead guitar (1996–2017, 2023–present); keyboards (2007–2017)

import type { MemberStatus } from '../types'

/** Splits on `sep` outside [[links]] and {{templates}}. */
export function splitTop(s: string, sep: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2)
    if (two === '{{' || two === '[[') { depth++; cur += two; i++; continue }
    if ((two === '}}' || two === ']]') && depth > 0) { depth--; cur += two; i++; continue }
    if (depth === 0 && s.startsWith(sep, i)) { out.push(cur); cur = ''; i += sep.length - 1; continue }
    cur += s[i]
  }
  out.push(cur)
  return out
}

const stripComments = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '')
const stripRefs = (s: string) => s.replace(/<ref[^>]*\/>/gi, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')

/** Wikitext → plain text: links become their text, formatting and leftover templates go. */
export function plain(s: string): string {
  let t = stripRefs(stripComments(s))
  // Templates that just wrap text keep it; the rest are dropped.
  for (let i = 0; i < 5; i++) {
    t = t.replace(/\{\{\s*(?:nowrap|nobr|small|lang|lang-[a-z]+|transl|nihongo|ill|interlanguage link)\s*\|([^{}]*)\}\}/gi, (_, inner: string) => {
      const parts = inner.split('|').map((p) => p.trim()).filter((p) => p && !p.includes('='))
      return /^lang/i.test(_.slice(2).trim()) && parts.length > 1 ? parts[1] : parts[0] ?? ''
    })
  }
  t = t.replace(/\{\{[^{}]*\}\}/g, '')
  t = t.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
  t = t.replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1')
  t = t.replace(/'''?/g, '').replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]+>/g, '')
  t = t.replace(/&nbsp;/g, ' ').replace(/&ndash;/g, '–')
  return t.replace(/\s+/g, ' ').trim()
}

/** The infobox's `| key = value` fields. */
export function parseInfobox(wikitext: string): Record<string, string> {
  const start = wikitext.search(/\{\{\s*Infobox (?:musical artist|band|person|musician)/i)
  if (start < 0) return {}
  let depth = 0
  let end = start
  for (let i = start; i < wikitext.length; i++) {
    if (wikitext.startsWith('{{', i)) { depth++; i++ } else if (wikitext.startsWith('}}', i)) {
      depth--; i++
      if (depth === 0) { end = i + 1; break }
    }
  }
  const body = stripComments(wikitext.slice(start + 2, end - 2))
  const fields: Record<string, string> = {}
  for (const part of splitTop(body, '|').slice(1)) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    const key = part.slice(0, eq).trim().toLowerCase().replace(/\s+/g, '_')
    fields[key] = part.slice(eq + 1).trim()
  }
  return fields
}

const LIST_TEMPLATE = /^\{\{\s*(?:hlist|flatlist|flat list|plainlist|plain list|ubl|unbulleted list|bulleted list)\s*\|?([\s\S]*)\}\}\s*$/i

/** An infobox list field (hlist, flatlist, bullets or commas) as plain items. */
export function listItems(value: string): string[] {
  let v = stripRefs(stripComments(value)).trim()
  const m = LIST_TEMPLATE.exec(v)
  if (m) v = m[1]
  const raw = /(^|\n)\s*\*/.test(v)
    ? v.split(/\n\s*\*/).map((x) => x.replace(/^\s*\*/, ''))
    : m ? splitTop(v, '|') : splitTop(v.replace(/<br\s*\/?>/gi, ','), ',')
  const out: string[] = []
  for (const r of raw) {
    const p = plain(r).replace(/^[,;\s]+|[,;\s]+$/g, '')
    if (p && !out.some((o) => o.toLowerCase() === p.toLowerCase())) out.push(p)
  }
  return out
}

export interface Period { from: string; to: string }   // to: '' = present

/** "1982–1997, 2007, 2020–present" → periods. "died 2014" isn't one. */
export function parsePeriods(text: string): Period[] {
  const t = text.replace(/\b(?:died|d\.|death in)\s*\d{4}/gi, '')
  const out: Period[] = []
  const re = /(\d{4})(?:\s*[–—-]\s*(\d{4}|\d{2}|present))?/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(t))) {
    const from = m[1]
    let to = m[2] ?? from
    if (/present/i.test(to)) to = ''
    else if (to.length === 2) to = from.slice(0, 2) + to
    out.push({ from, to })
  }
  return out
}

export interface WikiMember {
  name: string
  link?: string
  status: MemberStatus
  /** Roles with the years they were played; years empty when the line has none. */
  segments: { roles: string[]; periods: Period[] }[]
  deceased: boolean
}

function splitRoles(text: string): string[] {
  // "lead and rap vocals" → "lead vocals", "rap vocals".
  return plain(text).replace(/\b(\w+) and (\w+) vocals\b/gi, '$1 vocals, $2 vocals')
    .split(/,|\/|\band\b(?=\s+(?:backing|lead|rhythm|bass|drums|keyboards|guitar|vocals))/i)
    .map((r) => r.replace(/^\s*(?:and\s+)/i, '').trim())
    .filter((r) => r.length > 1 && r.length < 40)
}

/** One bullet of a members list. */
export function parseMemberLine(line: string, status: MemberStatus): WikiMember | null {
  let l = stripRefs(stripComments(line)).replace(/^\s*\*+\s*/, '').trim()
  if (!l) return null
  const linkM = /^\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/.exec(l)
  let name: string
  let link: string | undefined
  if (linkM) {
    link = linkM[1].trim()
    name = plain(linkM[2] ?? linkM[1]).replace(/\s*\([^)]*\)$/, '')
    l = l.slice(linkM[0].length)
  } else {
    const dash = l.search(/\s*[:–—]\s|\s-\s|\s\(/)
    name = plain(dash >= 0 ? l.slice(0, dash) : l)
    l = dash >= 0 ? l.slice(dash) : ''
  }
  if (!name || name.length > 60) return null
  const rest = l.replace(/^\s*[–—:-]\s*/, '')
  const deceased = /\b(?:died|death|deceased|†)/i.test(rest)
  const segments: WikiMember['segments'] = []
  // "roles (years)" pairs; a ";" separates role groups with their own years.
  const re = /([^()]*?)\(([^()]*)\)/g
  let m: RegExpExecArray | null
  let consumed = 0
  // Links go first: "[[Sampling (music)|sampler]]" has parentheses of its own.
  const clean = plain(rest)
  while ((m = re.exec(clean))) {
    const roles = splitRoles(m[1].replace(/^[;,\s]+/, ''))
    const periods = parsePeriods(m[2])
    if (roles.length === 0 && segments.length > 0 && periods.length) segments[segments.length - 1].periods.push(...periods)
    else segments.push({ roles, periods })
    consumed = re.lastIndex
  }
  const tail = clean.slice(consumed).replace(/^[;,\s]+/, '')
  if (tail.trim()) segments.push({ roles: splitRoles(tail), periods: [] })
  return { name, link, status, segments, deceased }
}

function statusFor(heading: string): MemberStatus | null {
  const h = heading.toLowerCase()
  const touring = /touring|session|live|additional|guest|support/.test(h)
  const former = /former|past|previous|ex-/.test(h)
  if (touring) return former ? 'former-touring' : 'current-touring'
  if (former) return 'former'
  if (/current|members|line-?up|personnel/.test(h)) return 'current'
  return null
}

/** The bullets of the "Members" / "Band members" / "Personnel" section. */
export function parseMembersSection(wikitext: string, currentNames: string[], pastNames: string[]): WikiMember[] {
  const head = /^(={2,3})\s*(?:band\s+)?(?:members|personnel|line-?up)\s*\1\s*$/im.exec(wikitext)
  if (!head) return []
  const level = head[1].length
  const after = wikitext.slice(head.index + head[0].length)
  const endRe = new RegExp(`^={2,${level}}[^=].*?={2,${level}}\\s*$`, 'm')
  const endIdx = after.search(endRe)
  const section = endIdx >= 0 ? after.slice(0, endIdx) : after
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const past = new Set(pastNames.map(key))
  const current = new Set(currentNames.map(key))
  const out: WikiMember[] = []
  let status: MemberStatus | null = null
  let skipping = false
  for (const raw of section.split('\n')) {
    const line = raw.trim()
    const sub = /^=+\s*(.+?)\s*=+$/.exec(line) ?? /^'''(.+?)'''\s*:?$/.exec(line) ?? /^;\s*(.+)$/.exec(line)
    if (sub) {
      const s = statusFor(plain(sub[1]))
      // A subsection about something else ("Timeline", "The fifth
      // member") isn't part of the line-up.
      if (s) { status = s; skipping = false } else skipping = true
      continue
    }
    if (skipping || !line.startsWith('*')) continue
    const m = parseMemberLine(line, status ?? 'current')
    if (!m) continue
    const k = key(m.name)
    const kl = key(m.link ?? '')
    const ended = m.segments.length > 0 && m.segments.every((s) => s.periods.length > 0 && s.periods.every((p) => p.to !== ''))
    const touring = status === 'current-touring' || status === 'former-touring'
    if (touring) m.status = ended ? 'former-touring' : 'current-touring'
    // The infobox's current / past lists are kept up to date more
    // reliably than the section headings.
    else if (current.has(k) || current.has(kl)) m.status = 'current'
    else if (past.has(k) || past.has(kl)) m.status = 'former'
    else if (status === null) m.status = ended ? 'former' : 'current'
    if (!out.some((o) => key(o.name) === key(m.name))) out.push(m)
  }
  return out
}

export interface WikiArtist {
  origin?: string
  genres: string[]
  labels: string[]
  periods: Period[]
  members: WikiMember[]
  currentNames: string[]
  pastNames: string[]
}

export function parseArtistArticle(wikitext: string): WikiArtist {
  const box = parseInfobox(wikitext)
  const origin = plain(box.origin || box.birth_place || '').replace(/\s*,\s*/g, ', ').replace(/,\s*$/, '')
  const currentNames = listItems(box.current_members ?? '')
  const pastNames = listItems(box.past_members ?? '')
  return {
    origin: origin || undefined,
    genres: listItems(box.genre ?? box.genres ?? ''),
    labels: listItems(box.label ?? box.labels ?? ''),
    periods: parsePeriods(listItems(box.years_active ?? '').join(', ')),
    members: parseMembersSection(wikitext, currentNames, pastNames),
    currentNames,
    pastNames,
  }
}
