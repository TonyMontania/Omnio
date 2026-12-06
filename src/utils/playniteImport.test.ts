import { describe, expect, it } from 'vitest'
import { launcherGameToItem } from './launcherImport'
import { parsePlayniteCsv, playtimeMinutes } from './playniteImport'

describe('playniteImport', () => {
  it('reads play time in seconds, clock and text forms', () => {
    expect(playtimeMinutes('7200')).toBe(120)
    expect(playtimeMinutes('1:30:00')).toBe(90)
    expect(playtimeMinutes('12h 30m')).toBe(750)
    expect(playtimeMinutes('')).toBeUndefined()
  })

  it('parses the exported CSV by column name', () => {
    const csv = [
      'Name,Source,Platforms,Playtime,CompletionStatus,UserScore,Genres,Tags,ReleaseDate,Favorite',
      '"Hades",Epic,PC (Windows),36000,Beaten,90,"Action, Roguelike",Indie,2020-09-17,True',
      'Celeste,Steam,PC (Windows),0,Plan to Play,,Platformer,,2018,',
    ].join('\n')
    const games = parsePlayniteCsv(csv)
    expect(games).toHaveLength(2)
    expect(games[0]).toMatchObject({ title: 'Hades', minutes: 600, status: 'completed', rating: 4.5, stores: ['Epic'], genres: ['Action', 'Roguelike'], favorite: true })
    const item = launcherGameToItem(games[1])
    expect(item).toMatchObject({ title: 'Celeste', gameStatus: 'backlog', releaseYear: '2018', platforms: ['PC (Windows)'] })
    expect(launcherGameToItem(games[0])).toMatchObject({ playTime: '10', favorite: true, gameStatus: 'completed' })
  })

  it('accepts semicolon-separated files and needs a name column', () => {
    expect(parsePlayniteCsv('Name;Playtime\nHades;60')[0]).toMatchObject({ title: 'Hades', minutes: 1 })
    expect(parsePlayniteCsv('Foo,Bar\n1,2')).toEqual([])
  })
})
