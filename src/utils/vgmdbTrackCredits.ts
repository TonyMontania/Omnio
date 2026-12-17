// Per-track credits on a VGMdb album page. VGMdb has no field for them:
// editors write them in the Notes ("M01-03: Composer: …", "Track 4
// Arranged by …", "Soprano (City of Tears): …") or next to a name in the
// Credits table ("Ana Ruiz (M1, M3)"). This reads those forms and gives
// each track its roles.

export interface TrackCredit { role: string; names: string[] }
export interface CreditTrack { disc: number; number: number; title: string }

const DASH = '[-~〜–—]'
// One reference: "M01", "#3", "Tr. 2", "Track 4", "12", "M1-3", "01~05".
const ONE_REF = `(?:M|#|Tr(?:ack)?s?\\.?\\s*)?\\d{1,3}(?:\\s*${DASH}\\s*(?:M|#)?\\d{1,3})?`
const REF_LIST = `${ONE_REF}(?:\\s*(?:,|&|and|、)\\s*${ONE_REF})*`
const LEADING_REFS = new RegExp(`^(?:\\[|\\()?(${REF_LIST})(?:\\]|\\))?\\s*(?::|\\.|\\)|-|–|/)?\\s+(.+)$`, 'i')
const ONLY_REFS = new RegExp(`^${REF_LIST}$`, 'i')
const DISC_LINE = /^[[(]?\s*(?:disc|cd|disk)\s*(\d+)\s*[\])]?\s*:?\s*(.*)$/i

const ROLE_WORDS: [RegExp, string][] = [
  [/compos|^music$/i, 'Composer'],
  [/arrang/i, 'Arranger'],
  [/lyric|words|written/i, 'Lyrics'],
  [/vocal|sung|singer|^song$/i, 'Vocals'],
  [/perform/i, 'Performer'],
]

/** "Composed by" → "Composer"; instruments and unusual roles stay as written. */
export function normalizeRole(raw: string): string {
  const role = raw.replace(/\s+by$/i, '').replace(/[:：]$/, '').trim()
  const hits = ROLE_WORDS.filter(([re]) => re.test(role)).map(([, name]) => name)
  if (hits.length > 0) return [...new Set(hits)].join(' & ')
  return role.charAt(0).toUpperCase() + role.slice(1)
}

function names(raw: string): string[] {
  return raw
    .split(/\s*(?:,|\/|、|;|&|\band\b)\s*/i)
    .map((s) => s.replace(/\([^)]*\)/g, '').replace(/^[“"']|[”"']$/g, '').trim())
    .filter((s) => s.length > 0 && s.length < 80)
}

/** Track numbers in a reference list: "M1-3, M5" → [1, 2, 3, 5]. */
export function parseRefs(raw: string): number[] {
  const out: number[] = []
  for (const part of raw.split(/\s*(?:,|&|\band\b|、)\s*/i)) {
    const nums = part.match(/\d{1,3}/g)?.map(Number) ?? []
    if (nums.length === 2 && new RegExp(DASH).test(part) && nums[1] >= nums[0] && nums[1] - nums[0] < 200) {
      for (let n = nums[0]; n <= nums[1]; n++) out.push(n)
    } else if (nums.length === 1) out.push(nums[0])
  }
  return [...new Set(out)]
}

/** "Composer: A, Arranger: B" / "Composed by A / Arranged by B" → roles. */
function rolesIn(text: string): TrackCredit[] {
  const out: TrackCredit[] = []
  // Split where a new role starts, so "Composer: A, B, Arranger: C" keeps A and B together.
  const pieces = text.split(/\s*(?:\/|;|\||,|・)\s*(?=[A-Za-z][A-Za-z &]{1,30}(?::|：|\s+by\b))/)
  for (const piece of pieces) {
    const m = piece.match(/^([A-Za-z][A-Za-z &]{1,30}?)(?:\s*[:：]|\s+by)\s+(.+)$/i)
    if (!m) continue
    const who = names(m[2])
    if (who.length > 0) out.push({ role: normalizeRole(m[1]), names: who })
  }
  return out
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function vgmdbTrackCredits(
  notes: string,
  credits: { role: string; names: string }[],
  tracks: CreditTrack[],
): Map<string, TrackCredit[]> {
  const result = new Map<string, TrackCredit[]>()
  const byTitle = new Map(tracks.map((t) => [norm(t.title), t]))
  const exists = new Set(tracks.map((t) => `${t.disc}:${t.number}`))

  const add = (disc: number, number: number, credit: TrackCredit) => {
    const key = `${disc}:${number}`
    if (!exists.has(key)) return
    const list = result.get(key) ?? []
    const same = list.find((c) => c.role === credit.role)
    if (same) { for (const n of credit.names) if (!same.names.includes(n)) same.names.push(n) }
    else list.push({ role: credit.role, names: [...credit.names] })
    result.set(key, list)
  }
  // Inside parentheses: track numbers or track titles.
  const targets = (inner: string, disc: number): { disc: number; number: number }[] => {
    if (ONLY_REFS.test(inner.trim())) return parseRefs(inner).map((number) => ({ disc, number }))
    return inner.split(/\s*(?:,|\/|、|;)\s*/).map((s) => byTitle.get(norm(s))).filter((t): t is CreditTrack => !!t)
  }

  let disc = 1
  for (const rawLine of notes.split('\n')) {
    let line = rawLine.trim()
    if (!line) continue
    const discLine = line.match(DISC_LINE)
    if (discLine) {
      disc = Number(discLine[1])
      line = discLine[2].trim()
      if (!line) continue
    }

    // "M01-03: Composer: A / Arranger: B", "Track 4 Arranged by C".
    const lead = line.match(LEADING_REFS)
    if (lead && /\d/.test(lead[1])) {
      const roles = rolesIn(lead[2])
      if (roles.length > 0) {
        for (const n of parseRefs(lead[1])) for (const r of roles) add(disc, n, r)
        continue
      }
    }

    // "Soprano (City of Tears): A" or "Composer (M1-3): A".
    const scoped = line.match(/^([A-Za-z][A-Za-z &]{1,30}?)\s*\(([^)]+)\)\s*(?::|：|\s+by)\s+(.+)$/i)
    if (scoped) {
      const who = names(scoped[3])
      for (const t of targets(scoped[2], disc)) if (who.length > 0) add(t.disc, t.number, { role: normalizeRole(scoped[1]), names: who })
      continue
    }

    // "Composer: A (M1, M3), B (M2)".
    const roleLine = line.match(/^([A-Za-z][A-Za-z &]{1,30}?)(?:\s*[:：]|\s+by)\s+(.+\(.+\).*)$/i)
    if (roleLine) addNamed(roleLine[1], roleLine[2], disc)
  }

  // Credits table cells: "Ana Ruiz (M1, M3), Ken Mori (M2)".
  for (const c of credits) addNamed(c.role, c.names, 1)

  function addNamed(role: string, cell: string, discNo: number) {
    for (const m of cell.matchAll(/([^,()/、]+?)\s*\(([^)]+)\)/g)) {
      const who = m[1].trim()
      if (!who) continue
      for (const t of targets(m[2], discNo)) add(t.disc, t.number, { role: normalizeRole(role), names: [who] })
    }
  }

  return result
}

/** "Composer: A, B · Arranger: C" */
export function creditLine(credits: TrackCredit[]): string {
  return credits.map((c) => `${c.role}: ${c.names.join(', ')}`).join(' · ')
}
