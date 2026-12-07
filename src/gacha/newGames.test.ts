import { describe, expect, it } from 'vitest'
import { nikkeTime, readNikkeCatalog, readNikkeEvents, readNikkePage } from './nikke'
import { readMadCalendar, readMadCatalog, readMadCharacter, readMadPortraits } from './makeDrama'
import { newGachaGame } from './presets'
import { buildRoster, dupeLevel, rarityClass, rarityLabel } from './roster'
import { pityOf, pullsLeft, sparkLeft } from './pity'
import { bannerNeed } from './planner'

const kst = (y: number, mo: number, d: number, h: number, mi = 0, s = 0) => Date.UTC(y, mo - 1, d, h - 9, mi, s)

describe('NIKKE', () => {
  it('reads the playable Nikkes with their rarity', () => {
    const data = { query: { pages: [
      { title: 'Rapi', categories: [{ title: 'Category:SR' }] },
      { title: 'Crown', categories: [{ title: 'Category:SSR' }] },
      { title: 'Soldier EG', categories: [{ title: 'Category:R' }] },
      { title: 'Someone', categories: [] },
    ] } }
    expect(readNikkeCatalog(data).map((e) => [e.name, e.rarity])).toEqual([['Crown', 3], ['Rapi', 2], ['Soldier EG', 1]])
  })

  it('reads a Nikke\'s page and story', () => {
    const page = `{{Playable Character
|name_en      = Rapi
|class        = attacker
|code         = fire
|burst        = 3
|weaponname   = Militaria
|weapontype   = ar
|manufacturer = elysion
|squad        = Counters
|rarity       = SR
}}
{{Description|Gifted in battle.}}
==Skills==
{{Skill table
|weaponname   = Militaria
|weapondesc   = ■ Affects target(s).<br>{{color|cyan|Deals 13.65% of ATK as damage.}}
|skillname1   = FF Formation
|skilltype1   = Passive
|skilldesc1   = {{color|cyan|ATK ▲ 10.9% for 20 sec.}}
|skillname3   = Warhead Volley
|skillcd3     = 40
|skilldesc3   = {{color|cyan|Deals 328.86% of {{color|orange|final}} ATK as damage.}}
}}`
    const story = `{{CharacterInfobox
 | squad = Counters
}}
== Profile ==
Rapi leads [[Counters]].
==Story==
=== Chapter 2 ===
TBA
==Trivia==
* Not this.`
    const info = readNikkePage(page, story)
    expect(info.intro).toBe('Gifted in battle.')
    expect(info.attributes.map((a) => a.value)).toEqual(['Attacker', 'Fire', 'III', 'Assault Rifle', 'Elysion', 'Counters'])
    expect(info.skills.map((s) => [s.kind, s.name])).toEqual([['Normal Attack', 'Militaria'], ['Skill 1', 'FF Formation'], ['Burst Skill', 'Warhead Volley']])
    expect(info.skills[2].description).toBe('Deals 328.86% of final ATK as damage.\nCooldown: 40 s')
    expect(info.lore).toEqual([{ title: 'Profile', text: 'Rapi leads Counters.' }])
  })

  it('reads the events table in UTC+9, rows sharing dates included', () => {
    const text = `{|class="wikitable sortable"
!Event
|-
<!--
|[[File:<Event> logo.png|250px|center|link=]]
-->
|[[File:Sky on the Rock logo.png|250px|center|link=Sky on the Rock]]
|{{#dateformat:19 november 2026}}
|{{#dateformat:3 december 2026}}<br>04:59:59
|
|-
|[[File:Most Beautiful Maid logo.png|250px|center|link=Most Beautiful Maid]]
|rowspan=2|{{#dateformat:8 october 2026}}
|rowspan=2|{{#dateformat:28 october 2026}}<br>23:59:59
|
|-
|[[File:Little Witch Trick logo.png|250px|center|link=Little Witch Trick]]
|{{#dateformat:1 january 2027}}
|}`
    const list = readNikkeEvents(text, (f) => (f.startsWith('Sky') ? 'sky.png' : undefined))
    expect(list.map((e) => [e.title, e.startAt, e.endAt, e.image])).toEqual([
      ['Sky on the Rock', kst(2026, 11, 19, 5), kst(2026, 12, 3, 4, 59, 59), 'sky.png'],
      ['Most Beautiful Maid', kst(2026, 10, 8, 5), kst(2026, 10, 28, 23, 59, 59), undefined],
      // Shares the dates above; its own "archived" cell is not a start.
      ['Little Witch Trick', kst(2026, 10, 8, 5), kst(2026, 10, 28, 23, 59, 59), undefined],
    ])
    expect(nikkeTime('{{#dateformat:3 december 2026}}', 5)).toBe(kst(2026, 12, 3, 5))
  })

  it('writes duplicates as limit breaks, then cores, and rarities as SSR', () => {
    const game = newGachaGame('nikke', '')
    const pick = game.banners[0]
    for (let i = 0; i < 6; i++) game.pulls.push({ id: `p${i}`, bannerId: pick.id, date: '2026-12-01', count: 1, rarity: 3, name: 'Crown', createdAt: i })
    const [crown] = buildRoster(game)
    expect(dupeLevel(game, crown).label).toBe('Core 2')
    expect(dupeLevel(game, { ...crown, copies: 3 }).label).toBe('LB2')
    expect(rarityLabel(game, 3)).toBe('SSR')
    expect(rarityClass(game, 3)).toBe('r5')
    expect(rarityClass(game, 2)).toBe('r4')
  })

  it('has no pity on Pick Up, and 200 pulls of mileage buy the featured one', () => {
    const game = newGachaGame('nikke', '')
    const pick = game.banners[0]
    game.pulls.push({ id: 'a', bannerId: pick.id, date: '2026-12-01', count: 150, rarity: 0, createdAt: 1 })
    game.pulls.push({ id: 'b', bannerId: pick.id, date: '2026-12-01', count: 1, rarity: 3, name: 'Crown', createdAt: 2 })
    let state = pityOf(game, pick)
    expect(pullsLeft(pick, state)).toBeUndefined()
    // A top pull doesn't touch the mileage.
    expect(sparkLeft(pick, state)).toBe(49)
    expect(bannerNeed(pick, state)).toEqual({ toTop: null, toFeatured: 49 })
    // Spending it starts the count again.
    game.pulls.push({ id: 'c', bannerId: pick.id, date: '2026-12-02', count: 0, rarity: 0, bannerStart: true, createdAt: 3 })
    state = pityOf(game, pick)
    expect(sparkLeft(pick, state)).toBe(200)
  })
})

describe('Make Drama: MAD', () => {
  const data = {
    characters: {
      CH0001: {
        code: 'CH0001', nameEn: 'Lucia', characterType: 1, defaultStar: 2, attributeType: 2, roleType: 3, positionType: 2, factionType: 200, divisionType: 2,
        descEn: 'An influencer nun.', birthday: [3, 10], hobbyEn: 'Taking selfies', cvEn: 'Yuzuki Momose', iconPath: 'Icon_CH0001', skillSetGroup: 1,
      },
      NP0402: { code: 'NP0402', nameEn: 'Enemy', characterType: 2 },
    },
    types: {
      attribute: { 2: { en: 'Urge' } }, role: { 3: { en: 'Supporter' } }, position: { 2: { en: 'Center' } },
      faction: { 200: { en: 'Feelharmony' } }, division: { 2: { en: 'Vermont' } },
    },
    skillSets: { 1: { 1: [110], 5: [102, 110, 190] } },
    skills: {
      102: { nameEn: 'Follower Increase III', descEn: ['Up by <color=#0094FF>10%</color>.'], categorize: 4, openStar: 5, icon: 'Icon_Skill_Passive_03' },
      110: { nameEn: 'Inner Light', descEn: ['Deals 150%.'], categorize: 1, openStar: 1, icon: 'Icon_NormalAttack' },
      190: { nameEn: 'Together with Harmonix', descEn: ['Heals all.'], categorize: 3, openStar: 1 },
    },
  }

  it('reads the playable characters', () => {
    expect(readMadCatalog(data)).toEqual([{ id: 'CH0001', name: 'Lucia', kind: 'character', rarity: 2 }])
  })

  it('finds portraits by name, as the roster spells them', () => {
    expect(readMadPortraits(data, ['LUCIA ', 'Nobody'])).toEqual({ 'LUCIA ': 'https://mad.altterisk.cc/icons/char/Icon_CH0001.webp' })
  })

  it('reads a character at its top star level', () => {
    const info = readMadCharacter(data, 'lucia')
    expect(info.birthday).toBe('03-10')
    expect(info.attributes.map((a) => a.value)).toEqual(['Urge', 'Supporter', 'Center', 'Feelharmony', 'Vermont', 'Yuzuki Momose'])
    expect(info.skills.map((s) => [s.kind, s.name])).toEqual([['Normal Attack', 'Inner Light'], ['Ultimate', 'Together with Harmonix'], ['Passive', 'Follower Increase III']])
    expect(info.skills[2].description).toBe('Up by 10%.\nFrom 5★')
    expect(info.skills[0].icon).toBe('https://mad.altterisk.cc/icons/skill/Icon_NormalAttack.webp')
    expect(info.portrait).toBe('https://mad.altterisk.cc/icons/char/Icon_CH0001.webp')
    expect(info.lore).toEqual([{ title: 'Hobby', text: 'Taking selfies' }])
  })

  it('reads events and rate-up summons', () => {
    const events = {
      events: [{ id: 1013, kind: 'main', name: { en: 'Under, Cover, Wear' }, start: '2026-12-03T10:30:00+09:00', end: '2027-01-07T04:59:59+09:00', banner: 'Thumbnail_PastStory_Event_Ev1013' }],
      banners: [{ start: '2026-12-03T10:30:00+09:00', end: '2026-12-17T04:59:59+09:00', codes: ['CH0001'] }, { start: '2026-12-17T05:00:00+09:00', codes: ['CH9999'] }],
    }
    expect(readMadCalendar(events, (c) => (c === 'CH0001' ? 'Lucia' : undefined))).toEqual([
      { id: 'mad-event-1013', title: 'Under, Cover, Wear', kind: 'event', startAt: kst(2026, 12, 3, 10, 30), endAt: kst(2027, 1, 7, 4, 59, 59), image: 'https://mad.altterisk.cc/icons/banner/Thumbnail_PastStory_Event_Ev1013.webp' },
      { id: `mad-banner-CH0001-${kst(2026, 12, 3, 10, 30)}`, title: 'Lucia', kind: 'banner', startAt: kst(2026, 12, 3, 10, 30), endAt: kst(2026, 12, 17, 4, 59, 59), featured: ['Lucia'] },
    ])
  })

  it('gives the standard summon a 3★ by the 200th pull', () => {
    const game = newGachaGame('makedrama', '')
    const standard = game.banners[1]
    game.pulls.push({ id: 'a', bannerId: standard.id, date: '2026-12-01', count: 120, rarity: 0, createdAt: 1 })
    expect(pullsLeft(standard, pityOf(game, standard))).toBe(80)
    expect(rarityLabel(game, 3)).toBe('3★')
  })
})
