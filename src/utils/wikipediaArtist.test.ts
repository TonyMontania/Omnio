import { describe, expect, it } from 'vitest'
import { listItems, parseArtistArticle, parseMemberLine, parsePeriods, plain } from './wikipediaArtist'

const ARTICLE = `{{Infobox musical artist
| name = Band
| origin = [[Buenos Aires]], Argentina
| genre = {{hlist|[[Argentine rock]]|[[new wave music|new wave]]|{{nowrap|[[post-punk]]}}}}
| years_active = {{flatlist|
* 1982–1997
* 2007
}}
| label = [[Sony Music Entertainment|Sony Music]], [[Columbia Records|Columbia]]
| current_members = * [[Zeta Bosio]]
| past_members = * [[Gustavo Cerati]]
}}
Intro.

==Band members==
=== Former members ===
* [[Gustavo Cerati]] – lead vocals, guitars <small>(1982–1997, 2007, died 2014)</small>
* [[Zeta Bosio]] – bass guitar, backing vocals <small>(1982–1997, 2007)</small>
=== Session and touring musicians ===
* Richard Coleman – guitars <small>(1982–1983; 1997)</small>
===Fourth member===
* Not a member – prose list
==Discography==
* [[Album]] (1984)
`

describe('wikipedia artist article', () => {
  it('reads the infobox', () => {
    const a = parseArtistArticle(ARTICLE)
    expect(a.origin).toBe('Buenos Aires, Argentina')
    expect(a.genres).toEqual(['Argentine rock', 'new wave', 'post-punk'])
    expect(a.labels).toEqual(['Sony Music', 'Columbia'])
    expect(a.periods).toEqual([{ from: '1982', to: '1997' }, { from: '2007', to: '2007' }])
  })

  it('reads the members section, trusting the infobox for who is current', () => {
    const m = parseArtistArticle(ARTICLE).members
    expect(m.map((x) => [x.name, x.status, x.deceased])).toEqual([
      ['Gustavo Cerati', 'former', true],
      ['Zeta Bosio', 'current', false],
      ['Richard Coleman', 'former-touring', false],
    ])
    expect(m[0].segments).toEqual([{ roles: ['lead vocals', 'guitars'], periods: [{ from: '1982', to: '1997' }, { from: '2007', to: '2007' }] }])
  })

  it('splits role groups with their own years and survives links with parentheses', () => {
    const m = parseMemberLine('* [[Mike Shinoda]] – lead and [[rapping|rap]] vocals, [[Sampling (music)|sampler]] (1996–2017, 2023–present); rhythm guitar (2001–2017)', 'current')!
    expect(m.segments).toEqual([
      { roles: ['lead vocals', 'rap vocals', 'sampler'], periods: [{ from: '1996', to: '2017' }, { from: '2023', to: '' }] },
      { roles: ['rhythm guitar'], periods: [{ from: '2001', to: '2017' }] },
    ])
    expect(parseMemberLine('*Andrés Ciro Martínez: vocals, harmonica', 'current')).toMatchObject({ name: 'Andrés Ciro Martínez', segments: [{ roles: ['vocals', 'harmonica'] }] })
  })

  it('cleans wikitext and lists', () => {
    expect(plain("'''[[Foo (band)|Foo]]'''<ref>x</ref> {{nowrap|bar}}")).toBe('Foo bar')
    expect(listItems('Andrés <br/> Daniel "Piti" Fernández')).toEqual(['Andrés', 'Daniel "Piti" Fernández'])
    expect(parsePeriods('1999–2017; died 2017')).toEqual([{ from: '1999', to: '2017' }])
  })
})
