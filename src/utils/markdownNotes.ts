// Reads Markdown notes as rows for the spreadsheet importer: an
// Obsidian vault (YAML properties between --- lines) or Notion's
// "Markdown & CSV" export (a # Title, then "Property: value" lines).
// Every property becomes a column; the rest of the note is "Note text".

export interface NoteFile { name: string; text: string }

const BODY = 'Note text'
const TITLE = 'title'

function unquote(v: string): string {
  const s = v.trim()
  if (s.startsWith('"') && s.endsWith('"') && s.length > 1) {
    try { return JSON.parse(s) as string } catch { return s.slice(1, -1) }
  }
  if (s.startsWith("'") && s.endsWith("'") && s.length > 1) return s.slice(1, -1).replace(/''/g, "'")
  return s
}

// Obsidian links in a value read as their text: [[Note|Shown]] → Shown, [[Note]] → Note.
const plainLinks = (s: string) => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a: string, b?: string) => b ?? a)

/** The simple YAML Obsidian writes: key: value, inline [a, b] lists and "- item" lists. */
export function parseFrontmatter(yaml: string): Record<string, string> {
  const out: Record<string, string> = {}
  let listKey: string | null = null
  const list: string[] = []
  const flush = () => { if (listKey) out[listKey] = list.splice(0).join(', '); listKey = null }
  for (const raw of yaml.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue
    const item = raw.match(/^\s+-\s*(.*)$/) ?? (listKey ? raw.match(/^-\s*(.*)$/) : null)
    if (item && listKey) { const v = plainLinks(unquote(item[1])); if (v) list.push(v); continue }
    const kv = raw.match(/^([^\s:][^:]*):\s*(.*)$/)
    if (!kv) continue
    flush()
    const key = kv[1].trim()
    const value = kv[2].trim()
    if (!value) { listKey = key; continue }
    out[key] = value.startsWith('[') && value.endsWith(']') && !value.startsWith('[[')
      ? value.slice(1, -1).split(',').map((v) => plainLinks(unquote(v))).filter(Boolean).join(', ')
      : plainLinks(unquote(value))
  }
  flush()
  return out
}

// Notion adds a 32-character id to every exported file name.
const cleanName = (name: string) => name.replace(/\.md$/i, '').replace(/\s+[0-9a-f]{32}$/i, '').trim()

/** One note's properties, title and text. */
export function parseNote(note: NoteFile): Record<string, string> {
  let text = note.text.charCodeAt(0) === 0xfeff ? note.text.slice(1) : note.text
  let props: Record<string, string> = {}
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---\s*(?:\r?\n|$)/)
  if (fm) {
    props = parseFrontmatter(fm[1])
    text = text.slice(fm[0].length)
  }
  const lines = text.split(/\r?\n/)
  let i = 0
  while (i < lines.length && !lines[i].trim()) i++
  let heading = ''
  const h1 = lines[i]?.match(/^#\s+(.+?)\s*$/)
  if (h1) {
    heading = h1[1]
    i++
    // Notion: "Property: value" lines straight under the title.
    if (!fm) {
      while (i < lines.length && !lines[i].trim()) i++
      for (; i < lines.length; i++) {
        const kv = lines[i].match(/^([^:#\-*>|`[\]]{1,40}):\s+(.+)$/)
        if (!kv) break
        props[kv[1].trim()] = plainLinks(kv[2].trim())
      }
    }
  }
  const titleKey = Object.keys(props).find((k) => /^(title|name|nombre|t[ií]tulo)$/i.test(k))
  const title = (titleKey ? props[titleKey] : '') || heading || cleanName(note.name)
  if (titleKey) delete props[titleKey]
  const body = lines.slice(i).join('\n')
    .replace(/^\s*!\[[^\]]*\]\([^)]*\)\s*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return { [TITLE]: title, ...props, ...(body ? { [BODY]: plainLinks(body) } : {}) }
}

/** All notes as one table: title first, then every property in the order it first appears. */
export function notesToTable(notes: NoteFile[]): { headers: string[]; rows: string[][] } {
  // Omnio's own vault export marks its index note; it isn't a title.
  const parsed = notes.map(parseNote).filter((p) => !Object.keys(p).some((k) => k.toLowerCase() === INDEX_MARK))
  // "Status" in one note and "status" in another are the same column.
  const headers: string[] = [TITLE]
  const column = new Map<string, string>([[TITLE, TITLE]])
  for (const p of parsed) for (const k of Object.keys(p)) {
    if (k === BODY || column.has(k.toLowerCase())) continue
    column.set(k.toLowerCase(), k)
    headers.push(k)
  }
  if (parsed.some((p) => p[BODY])) headers.push(BODY)
  const rows = parsed.map((p) => {
    const row = headers.map(() => '')
    for (const [k, v] of Object.entries(p)) {
      const i = k === BODY ? headers.length - 1 : headers.indexOf(column.get(k.toLowerCase())!)
      if (i >= 0 && !row[i]) row[i] = v
    }
    return row
  })
  return { headers, rows }
}

/** The property Omnio puts on the index note of an exported vault. */
export const INDEX_MARK = 'omnio-index'
