import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import es from './es'
import fr from './fr'
import { getLanguage, loadLanguage, locale, plural, setLanguage, t } from './index'
import pt from './pt'

beforeAll(() => loadLanguage('es'))

afterEach(() => setLanguage('en'))

describe('i18n', () => {
  it('returns the English text when no translation exists', () => {
    setLanguage('es')
    expect(t('Some text nobody translated')).toBe('Some text nobody translated')
  })

  it('translates known strings in the active language', () => {
    expect(t('Language')).toBe('Language')
    setLanguage('es')
    expect(t('Language')).toBe('Idioma')
  })

  it('fills placeholders and leaves unknown ones alone', () => {
    expect(t('{n} of {total}', { n: 3, total: 9 })).toBe('3 of 9')
    expect(t('{n} and {missing}', { n: 1 })).toBe('1 and {missing}')
  })

  it('picks singular or plural', () => {
    expect(plural(1, '{n} item', '{n} items')).toBe('1 item')
    expect(plural(4, '{n} item', '{n} items')).toBe('4 items')
  })

  it('fills extra placeholders in plural forms and translates them', () => {
    const one = 'Merged {n} variant across {items}'
    const other = 'Merged {n} variants across {items}'
    expect(plural(2, one, other, { items: plural(3, '{n} item', '{n} items') })).toBe('Merged 2 variants across 3 items')
    setLanguage('es')
    expect(plural(1, '{n} item', '{n} items')).toBe('1 elemento')
    expect(plural(2, one, other, { items: plural(3, '{n} item', '{n} items') })).toBe('Se unificaron 2 variantes en 3 elementos')
  })

  it('treats missing values as empty', () => {
    expect(t('Saved to {path}', { path: undefined })).toBe('Saved to ')
  })

  it('switches the date locale with the language', () => {
    expect(locale()).toBe('en-US')
    setLanguage('es')
    expect(getLanguage()).toBe('es')
    expect(locale()).toBe('es-AR')
  })
})

describe('dictionaries', () => {
  const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')

  it.each([['pt', pt], ['fr', fr]])('%s covers every Spanish key and keeps its placeholders', (_, other) => {
    expect(Object.keys(other).sort()).toEqual(Object.keys(es).sort())
    for (const [key, value] of Object.entries(other)) {
      expect(value.length, key).toBeGreaterThan(0)
      expect(placeholders(value), key).toBe(placeholders(key))
    }
  })

  it('loads Portuguese and French with their own locale', async () => {
    await loadLanguage('pt')
    await loadLanguage('fr')
    setLanguage('pt')
    expect(t('Language')).not.toBe('Language')
    expect(locale()).toBe('pt-BR')
    setLanguage('fr')
    expect(t('Language')).not.toBe('Language')
    expect(locale()).toBe('fr-FR')
  })
})

describe('library order', () => {
  it('stays alphabetical in the interface language', async () => {
    const { CATEGORIES } = await import('../categories')
    expect(CATEGORIES.map((c) => c.label).slice(0, 4)).toEqual(['Anime', 'Board Games', 'Books', 'Donghua'])
    setLanguage('es')
    expect(CATEGORIES.map((c) => c.label)).toEqual([
      'Anime', 'Cartas Coleccionables', 'Cómics Occidentales', 'Donghua', 'Figuras', 'Juegos', 'Juegos de Mesa', 'Libros', 'Manga',
      'Manhua', 'Manhwa', 'Música', 'Novelas Ligeras', 'Novelas Visuales', 'Películas', 'Series',
    ])
    setLanguage('en')
    expect(CATEGORIES[2].label).toBe('Books')
  })
})
