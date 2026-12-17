export type Language = 'en' | 'es' | 'pt' | 'fr'

export const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'pt', label: 'Português' },
  { value: 'fr', label: 'Français' },
]

type Dictionary = Record<string, string>

const LOADERS: Record<Language, () => Promise<Dictionary>> = {
  en: async () => ({}),
  es: () => import('./es').then((m) => m.default),
  pt: () => import('./pt').then((m) => m.default),
  fr: () => import('./fr').then((m) => m.default),
}
const DICTIONARIES: Partial<Record<Language, Dictionary>> = { en: {} }

export async function loadLanguage(language: Language = current): Promise<void> {
  if (!DICTIONARIES[language]) DICTIONARIES[language] = await LOADERS[language]()
}

const LOCALES: Record<Language, string> = { en: 'en-US', es: 'es-AR', pt: 'pt-BR', fr: 'fr-FR' }

const STORAGE_KEY = 'omnio.language'

function storedLanguage(): Language {
  try {
    const v = globalThis.localStorage?.getItem(STORAGE_KEY)
    return v === 'es' || v === 'pt' || v === 'fr' ? v : 'en'
  } catch {
    return 'en'
  }
}

let current: Language = storedLanguage()
const listeners = new Set<() => void>()

export function setLanguage(language: Language): void {
  const next = language in LOADERS ? language : 'en'
  if (typeof document !== 'undefined') document.documentElement.lang = next
  try { globalThis.localStorage?.setItem(STORAGE_KEY, next) } catch {}
  if (next === current) return
  current = next
  const notify = () => { for (const fn of listeners) fn() }
  if (DICTIONARIES[next]) notify()
  else void loadLanguage(next).then(() => { if (current === next) notify() })
}

export function onLanguageChange(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function compareText(a: string, b: string): number {
  return a.localeCompare(b, LOCALES[current], { sensitivity: 'base' })
}

export function getLanguage(): Language {
  return current
}

export function locale(): string {
  return LOCALES[current]
}

export function t(text: string, vars?: Record<string, unknown>): string {
  const out = DICTIONARIES[current]?.[text] ?? text
  if (!vars) return out
  return out.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name] ?? '') : whole))
}

export function tk(text: string): string {
  return text
}

export function plural(n: number, one: string, other: string, vars?: Record<string, unknown>): string {
  return t(n === 1 ? one : other, { ...vars, n: n.toLocaleString(locale()) })
}
