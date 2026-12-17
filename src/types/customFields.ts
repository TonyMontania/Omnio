export type LibraryCustomFieldKind = 'text' | 'number' | 'date' | 'boolean' | 'select'

export interface LibraryCustomFieldDef {
  id: string
  name: string
  kind: LibraryCustomFieldKind
  options?: string[]
  description?: string
  showOnCard?: boolean
  createdAt: number
}

export type LibraryCustomFieldValue = string | number | boolean | null

export function normalizeLibraryCustomValue(def: LibraryCustomFieldDef, raw: unknown): LibraryCustomFieldValue {
  switch (def.kind) {
    case 'text': {
      if (raw == null) return null
      const s = String(raw).trim()
      return s.length === 0 ? null : s
    }
    case 'number': {
      if (raw === '' || raw == null) return null
      const n = Number(raw)
      return isNaN(n) ? null : n
    }
    case 'date':
      if (!raw) return null
      return String(raw)
    case 'boolean':
      return !!raw
    case 'select': {
      if (raw == null || raw === '') return null
      const v = String(raw)
      if (def.options && !def.options.includes(v)) return null
      return v
    }
  }
}

export function displayLibraryCustomValue(def: LibraryCustomFieldDef, value: LibraryCustomFieldValue): string {
  if (value == null || value === '') return '—'
  switch (def.kind) {
    case 'boolean':
      return value ? 'Yes' : 'No'
    default:
      return String(value)
  }
}
