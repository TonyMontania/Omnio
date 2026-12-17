export function parseCsv(input: string, delimiter = ','): string[][] {
  const rows: string[][] = []
  let cur: string[] = []
  let field = ''
  let inQuotes = false
  const stripped = input.charCodeAt(0) === 0xFEFF ? input.slice(1) : input
  for (let i = 0; i < stripped.length; i++) {
    const ch = stripped[i]
    if (inQuotes) {
      if (ch === '"') {
        if (stripped[i + 1] === '"') { field += '"'; i++ }
        else { inQuotes = false }
      } else { field += ch }
    } else {
      if (ch === '"') inQuotes = true
      else if (ch === delimiter) { cur.push(field); field = '' }
      else if (ch === '\n') { cur.push(field); rows.push(cur); cur = []; field = '' }
      else if (ch !== '\r') field += ch
    }
  }
  if (field.length > 0 || cur.length > 0) { cur.push(field); rows.push(cur) }
  return rows.filter((r) => r.some((f) => f.length > 0))
}

export function colIndex(headers: string[], ...names: string[]): number {
  for (const n of names) {
    const target = n.trim().toLowerCase()
    const idx = headers.findIndex((h) => h.trim().toLowerCase() === target)
    if (idx >= 0) return idx
  }
  return -1
}

function csvCell(v: unknown): string {
  if (v === undefined || v === null) return ''
  const s = Array.isArray(v) ? v.join('; ') : String(v)
  if (s === '') return ''
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"'
  return s
}

export function buildCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return ''
  const seen = new Set<string>()
  const headers: string[] = []
  for (const r of rows) {
    for (const k of Object.keys(r)) {
      if (!seen.has(k)) { seen.add(k); headers.push(k) }
    }
  }
  const lines: string[] = [headers.map(csvCell).join(',')]
  for (const r of rows) lines.push(headers.map((h) => csvCell(r[h])).join(','))
  return lines.join('\r\n') + '\r\n'
}
