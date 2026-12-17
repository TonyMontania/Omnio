// Per-track credits on a VGMdb album page. VGMdb has no field for them:
// editors write them in the Notes, in a few common shapes —
//   "M01-03: Composer: A / Arranger: B" or "Track 4 Arranged by C",
//   a heading ("M-1.01", "Disc 2 M-1", "\"Kuroi Uta\" (Disc 2 M-1)")
//   followed by one "Role: Names" line each, until a blank line,
//   "Soprano (City of Tears): A" or "Composer (M3, M5): A",
// or next to a name in the Credits table ("Ana Ruiz (M1, M3)").
// This reads those and gives each track its roles.

export interface TrackCredit { role: string; names: string[] }
export interface CreditTrack { disc: number; number: number; title: string }
interface Target { disc: number; number: number }

const DASH = '[-~〜–—]'
// One reference: "M01", "M-1.01", "#3", "Tr. 2", "Track 4", "12", "M1-3", "01~05".
const ONE_REF = `(?:M-?|#|Tr(?:ack)?s?\\.?\\s*)?(?:\\d{1,2}\\.)?\\d{1,3}(?:\\s*${DASH}\\s*(?:M-?|#)?\\d{1,3})?`
const REF_LIST = `${ONE_REF}(?:\\s*(?:,|&|and|、)\\s*${ONE_REF})*`
const LEADING_REFS = new RegExp(`^(?:\\[|\\()?(${REF_LIST})(?:\\]|\\))?\\s*(?::|\\.|\\)|-|–|/)?\\s+(.+)$`, 'i')
const ONLY_REFS = new RegExp(`^(?:\\[|\\()?${REF_LIST}(?:\\]|\\))?:?$`, 'i')
const DISC_LINE = /^[[(]?\s*(?:disc|cd|disk)\s*(\d+)\s*[\])]?\s*:?\s*(.*)$/i
// "Disc 2 M-1", "(Disc 2 M-1, M-3)", "\"Kuroi Uta\" (Disc 2 M-1)".
const DISC_REFS = /(?:^|\()\s*(?:disc|cd|disk)\s*(\d+)\s*[,:]?\s*((?:M-?|#|Tr(?:ack)?\.?\s*)?\d[\d\s,~〜–—&-]*?)\s*(?:\)|$)/i
// "Role: names" or "Role by names". Roles are short words, not sentences.
const ROLE = `[A-Za-z][A-Za-z.&,' ]{0,40}?`

const ABBREVIATIONS: Record<string, string> = {
  gt: 'Guitar', gtr: 'Guitar', ba: 'Bass', b: 'Bass', dr: 'Drums', drs: 'Drums', key: 'Keyboards', kb: 'Keyboards',
  kbd: 'Keyboards', pf: 'Piano', vo: 'Vocals', vox: 'Vocals', cho: 'Chorus', vn: 'Violin', vc: 'Cello', perc: 'Percussion',
}
const ROLE_WORDS: [RegExp, string][] = [
  [/compos|^music$/i, 'Composer'],
  [/arrang/i, 'Arranger'],
  [/lyric|words|written/i, 'Lyrics'],
  [/vocal|sung|singer|^song$/i, 'Vocals'],
  [/perform/i, 'Performer'],
]

/** "Composed by" → ["Composer"]; "Music Compose, Lyrics & Vocal" → three roles; instruments stay as written. */
export function normalizeRoles(raw: string): string[] {
  const role = raw.replace(/\s+by$/i, '').replace(/[:：]$/, '').trim()
  const abbr = ABBREVIATIONS[role.toLowerCase().replace(/\.$/, '')]
  if (abbr) return [abbr]
  const hits = ROLE_WORDS.filter(([re]) => re.test(role)).map(([, name]) => name)
  if (hits.length > 0) return hits
  return [role.charAt(0).toUpperCase() + role.slice(1)]
}

function names(raw: string): string[] {
  return raw
    .split(/\s*(?:,|\/|、|;|&|\band\b)\s*/i)
    .map((s) => s.replace(/\([^)]*\)/g, '').replace(/^[“"']|[”"']$/g, '').trim())
    .filter((s) => s.length > 0 && s.length < 80)
}

/** Tracks in a reference list: "M1-3, M5" → 1, 2, 3, 5; "M-2.04" → disc 2, track 4. */
export function parseRefs(raw: string, disc = 1): Target[] {
  const out: Target[] = []
  for (const part of raw.split(/\s*(?:,|&|\band\b|、)\s*/i)) {
    const dotted = part.match(/(\d{1,2})\.(\d{1,3})/)
    if (dotted) { out.push({ disc: Number(dotted[1]), number: Number(dotted[2]) }); continue }
    const nums = part.match(/\d{1,3}/g)?.map(Number) ?? []
    if (nums.length === 2 && new RegExp(`\\d\\s*${DASH}\\s*(?:M-?|#)?\\d`).test(part) && nums[1] >= nums[0] && nums[1] - nums[0] < 200) {
      for (let n = nums[0]; n <= nums[1]; n++) out.push({ disc, number: n })
    } else if (nums.length === 1) out.push({ disc, number: nums[0] })
  }
  return out
}

/** "Composer: A, Arranger: B" / "Composed by A / Arranged by B" → roles. */
function rolesIn(text: string): TrackCredit[] {
  const out: TrackCredit[] = []
  // Split where a new role starts, so "Composer: A, B, Arranger: C" keeps A and B together.
  const pieces = text.split(/\s*(?:\/|;|\||,|・)\s*(?=[A-Za-z][A-Za-z &]{1,30}(?::|：|\s+by\b))/)
  let pending: string[] = []
  for (const piece of pieces) {
    const m = piece.match(new RegExp(`^(${ROLE})(?:\\s*[:：]|\\s+by)\\s+(.+)$`, 'i'))
    if (!m) {
      // "Music Compose, Lyrics & Vocal: X" splits into a bare role first.
      if (/^[A-Za-z][A-Za-z &]{1,30}$/.test(piece.trim())) pending.push(...normalizeRoles(piece))
      continue
    }
    const who = names(m[2])
    if (who.length > 0) for (const role of [...pending, ...normalizeRoles(m[1])]) out.push({ role, names: who })
    pending = []
  }
  return out
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
// "Hana Kikuchi" and "Kikuchi Hana" are the same person written in two orders.
const personKey = (s: string) => norm(s).split(' ').sort().join(' ')

export function vgmdbTrackCredits(
  notes: string,
  credits: { role: string; names: string }[],
  tracks: CreditTrack[],
): Map<string, TrackCredit[]> {
  const result = new Map<string, TrackCredit[]>()
  const byTitle = new Map(tracks.map((t) => [norm(t.title), t]))
  const exists = new Set(tracks.map((t) => `${t.disc}:${t.number}`))

  const add = (target: Target, credit: TrackCredit) => {
    const key = `${target.disc}:${target.number}`
    if (!exists.has(key)) return
    const list = result.get(key) ?? []
    let entry = list.find((c) => c.role === credit.role)
    if (!entry) { entry = { role: credit.role, names: [] }; list.push(entry) }
    for (const n of credit.names) if (!entry.names.some((x) => personKey(x) === personKey(n))) entry.names.push(n)
    result.set(key, list)
  }
  // Inside parentheses: track numbers or track titles.
  const targets = (inner: string, disc: number): Target[] => {
    const discRef = inner.match(DISC_REFS)
    if (discRef) return parseRefs(discRef[2], Number(discRef[1]))
    if (ONLY_REFS.test(inner.trim())) return parseRefs(inner, disc)
    return inner.split(/\s*(?:,|\/|、|;)\s*/).map((s) => byTitle.get(norm(s))).filter((t): t is CreditTrack => !!t)
  }

  let disc = 1
  let block: Target[] | null = null
  for (const rawLine of notes.split('\n')) {
    let line = rawLine.trim()
    if (!line) { block = null; continue }

    // Headings that open a block of "Role: Names" lines.
    if (ONLY_REFS.test(line) && /\d/.test(line)) { block = parseRefs(line.replace(/[[\]():]/g, ''), disc); continue }
    const discHeading = line.match(DISC_REFS)
    if (discHeading && (discHeading.index === 0 || /^["“'].+["”']\s*\(/.test(line))) {
      block = parseRefs(discHeading[2], Number(discHeading[1]))
      continue
    }
    const titleHeading = line.match(/^["“'](.+)["”']$/)
    if (titleHeading && byTitle.has(norm(titleHeading[1]))) { block = [byTitle.get(norm(titleHeading[1]))!]; continue }

    const discLine = line.match(DISC_LINE)
    if (discLine) {
      disc = Number(discLine[1])
      line = discLine[2].trim()
      if (!line) continue
    }

    if (block) {
      for (const r of rolesIn(line)) for (const t of block) add(t, r)
      continue
    }

    // "M01-03: Composer: A / Arranger: B", "Track 4 Arranged by C".
    const lead = line.match(LEADING_REFS)
    if (lead && /\d/.test(lead[1])) {
      const roles = rolesIn(lead[2])
      if (roles.length > 0) {
        for (const t of parseRefs(lead[1], disc)) for (const r of roles) add(t, r)
        continue
      }
    }

    // "Soprano (City of Tears): A" or "Composer (M1-3): A".
    const scoped = line.match(new RegExp(`^(${ROLE})\\s*\\(([^)]+)\\)\\s*(?::|：|\\s+by)\\s+(.+)$`, 'i'))
    if (scoped) {
      const who = names(scoped[3])
      if (who.length > 0) for (const t of targets(scoped[2], disc)) for (const role of normalizeRoles(scoped[1])) add(t, { role, names: who })
      continue
    }

    // "Composer: A (M1, M3), B (M2)".
    const roleLine = line.match(new RegExp(`^(${ROLE})(?:\\s*[:：]|\\s+by)\\s+(.+\\(.+\\).*)$`, 'i'))
    if (roleLine) addNamed(roleLine[1], roleLine[2], disc)
  }

  // Credits table cells: "Ana Ruiz (M1, M3), Ken Mori (M2)".
  for (const c of credits) addNamed(c.role, c.names, 1)

  function addNamed(role: string, cell: string, discNo: number) {
    for (const m of cell.matchAll(/([^,()/、]+?)\s*\(([^)]+)\)/g)) {
      const who = m[1].trim()
      // "Keiichi Okabe (MONACA)" names a studio, not tracks.
      if (!who || !/\d/.test(m[2])) continue
      for (const t of targets(m[2], discNo)) for (const r of normalizeRoles(role)) add(t, { role: r, names: [who] })
    }
  }

  return result
}

/** "Composer: A, B · Arranger: C" */
export function creditLine(credits: TrackCredit[]): string {
  return credits.map((c) => `${c.role}: ${c.names.join(', ')}`).join(' · ')
}
