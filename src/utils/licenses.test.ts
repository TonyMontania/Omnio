import { describe, expect, it } from 'vitest'
import { englishLicenses, licenseLine, spanishLicenses } from './licenses'

describe('licenses', () => {
  it('takes the English publishers from MangaUpdates', () => {
    const list = englishLicenses({ publishers: [
      { publisher_name: 'Hakusensha', type: 'Original' },
      { publisher_name: 'Dark Horse', type: 'English' },
      { publisher_name: 'Dark Horse', type: 'English', notes: 'Deluxe' },
    ] })
    expect(list).toEqual([{ lang: 'en', publisher: 'Dark Horse' }])
  })

  it('reads each Spanish-speaking country\'s edition from the infobox', () => {
    const wikitext = `{{Infobox animanga/Manga
|autor = [[Kentaro Miura]]
|editorial = [[Hakusensha]]
|editorial_otros = {{Bandera|España}} [[Glénat]] (antes), [[Panini Cómics|Panini]]<ref>x</ref><br>{{bandera|MEX}} [[Panini Cómics|Panini]]<br />{{Bandera|ARG}} [[Editorial Ivrea|Ivrea]]<br>{{Bandera|EUA}} [[Dark Horse Comics]]
|revista = [[Young Animal]]
}}`
    expect(spanishLicenses(wikitext)).toEqual([
      { lang: 'es', publisher: 'Panini', countries: ['España', 'México'] },
      { lang: 'es', publisher: 'Ivrea', countries: ['Argentina'] },
    ])
    expect(spanishLicenses('{{Infobox animanga/Manga\n|autor = X\n}}')).toEqual([])
  })

  it('writes a line per language', () => {
    const list = [{ lang: 'en' as const, publisher: 'Viz' }, { lang: 'es' as const, publisher: 'Ivrea', countries: ['Argentina', 'España'] }]
    expect(licenseLine(list, 'en')).toBe('Viz')
    expect(licenseLine(list, 'es')).toBe('Ivrea (Argentina, España)')
  })
})
