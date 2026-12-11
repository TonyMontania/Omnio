// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { parseCollection, parsePlays, parseSearch, parseThings, thingPatch } from './bgg'

const xml = (s: string) => new DOMParser().parseFromString(s, 'text/xml')

describe('BoardGameGeek XML', () => {
  it('reads search results', () => {
    const doc = xml('<items total="2"><item type="boardgame" id="13"><name type="primary" value="CATAN"/><yearpublished value="1995"/></item><item id="0"><name value=""/></item></items>')
    expect(parseSearch(doc)).toEqual([{ id: '13', name: 'CATAN', year: '1995' }])
  })

  it('reads a game and turns it into editor fields', () => {
    const doc = xml(`<items><item type="boardgame" id="174430">
      <thumbnail>t.jpg</thumbnail><image>https://cf.geekdo-images.com/x.jpg</image>
      <name type="primary" sortindex="1" value="Gloomhaven"/><name type="alternate" value="Gloomhaven (Deutsch)"/>
      <description>Fight &amp;amp; explore.&amp;#10;&amp;#10;&amp;#10;More.</description>
      <yearpublished value="2017"/><minplayers value="1"/><maxplayers value="4"/><playingtime value="120"/><minage value="14"/>
      <link type="boardgamecategory" id="1" value="Adventure"/><link type="boardgamemechanic" id="2" value="Hand Management"/>
      <link type="boardgamedesigner" id="3" value="Isaac Childres"/><link type="boardgamedesigner" id="4" value="(Uncredited)"/>
      <link type="boardgamepublisher" id="5" value="Cephalofair Games"/>
      <statistics><ratings><averageweight value="3.9123"/></ratings></statistics>
    </item></items>`)
    const [g] = parseThings(doc)
    expect(g).toMatchObject({ id: '174430', name: 'Gloomhaven', year: '2017', minPlayers: '1', maxPlayers: '4', playTime: '120', minAge: '14', weight: '3.9', designers: ['Isaac Childres'], image: 'https://cf.geekdo-images.com/x.jpg' })
    expect(g.description).toBe('Fight & explore.\n\nMore.')
    expect(thingPatch(g)).toMatchObject({ title: 'Gloomhaven', bggId: '174430', bgWeight: '3.9', genres: ['Adventure'], bgMechanics: ['Hand Management'], publishers: ['Cephalofair Games'], alternativeTitles: ['Gloomhaven (Deutsch)'] })
  })

  it('reads a collection by status and leaves played-only games out', () => {
    const doc = xml(`<items totalitems="3">
      <item objecttype="thing" objectid="1"><name>Owned</name><yearpublished>2010</yearpublished><stats><rating value="8"/></stats><status own="1" prevowned="0" wishlist="0"/><numplays>3</numplays></item>
      <item objectid="2"><name>Wanted</name><stats><rating value="N/A"/></stats><status own="0" wishlist="1"/><numplays>0</numplays></item>
      <item objectid="3"><name>Played</name><status own="0"/><numplays>1</numplays></item>
    </items>`)
    expect(parseCollection(doc).map((g) => [g.name, g.status, g.plays, g.rating])).toEqual([['Owned', 'owned', 3, 8], ['Wanted', 'wishlist', 0, undefined]])
  })

  it('reads plays, repeating quantity and finding the winner', () => {
    const doc = xml(`<plays total="1"><play id="9" date="2026-04-01" quantity="2" length="50">
      <item name="Azul" objectid="230802"/><comments>Close one</comments>
      <players><player username="ana1" name="Ana" win="0"/><player username="" name="Leo" win="1"/></players>
    </play></plays>`)
    const plays = parsePlays(doc).get('230802')!
    expect(plays).toHaveLength(2)
    expect(plays[0]).toEqual({ id: 'bgg-9', date: '2026-04-01', players: ['Ana', 'Leo'], winner: 'Leo', minutes: 50, note: 'Close one' })
    expect(plays[1].id).toBe('bgg-9-1')
  })
})
