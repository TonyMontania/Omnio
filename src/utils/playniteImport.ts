// Playnite library CSV, as written by its "Library Exporter Advanced"
// add-on. Columns are matched by name (the add-on lets the player pick
// them), so any subset works as long as there is a name column.

import type { GameStatus } from '../types/entities'
import { colIndex, parseCsv } from './csv'
import type { LauncherGame } from './launcherImport'

const STATUS: Record<string, GameStatus> = {
  'not played': 'backlog', 'plan to play': 'backlog', 'on hold': 'backlog',
  'playing': 'playing', 'played': 'played', 'beaten': 'completed', 'completed': 'completed', 'abandoned': 'dropped',
}

const list = (v?: string) => (v ?? '').split(/[,;|]/).map((s) => s.trim()).filter(Boolean)

/** Playnite counts play time in seconds; also takes "h:mm:ss" and "12h 30m". */
export function playtimeMinutes(raw?: string): number | undefined {
  const v = (raw ?? '').trim()
  if (!v) return undefined
  if (/^\d+(?:\.\d+)?$/.test(v)) return parseFloat(v) / 60
  const clock = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(v)
  if (clock) return parseInt(clock[1], 10) * 60 + parseInt(clock[2], 10) + (clock[3] ? parseInt(clock[3], 10) / 60 : 0)
  const h = /(\d+(?:[.,]\d+)?)\s*h/i.exec(v)
  const m = /(\d+)\s*m/i.exec(v)
  if (!h && !m) return undefined
  return (h ? parseFloat(h[1].replace(',', '.')) * 60 : 0) + (m ? parseInt(m[1], 10) : 0)
}

export function parsePlayniteCsv(text: string): LauncherGame[] {
  const first = text.split(/\r?\n/, 1)[0] ?? ''
  const table = parseCsv(text, first.split(';').length > first.split(',').length ? ';' : ',')
  if (table.length < 2) return []
  const h = table[0]
  const col = (...names: string[]) => colIndex(h, ...names)
  const iName = col('Name', 'Title', 'Game')
  if (iName < 0) return []
  const iTime = col('Playtime', 'Play time', 'Time played')
  const iStatus = col('CompletionStatus', 'Completion Status', 'Completion status', 'Status')
  const iScore = col('UserScore', 'User Score', 'User score')
  const iSource = col('Source', 'Sources', 'Library')
  const iPlatform = col('Platforms', 'Platform')
  const iGenres = col('Genres', 'Genre')
  const iDevs = col('Developers', 'Developer')
  const iPubs = col('Publishers', 'Publisher')
  const iTags = col('Tags', 'Tag')
  const iCats = col('Categories', 'Category')
  const iDate = col('ReleaseDate', 'Release Date', 'Release date', 'ReleaseYear', 'Release Year')
  const iFav = col('Favorite', 'Favourite')
  const iId = col('Id', 'GameId', 'Game Id')
  const at = (row: string[], i: number) => (i >= 0 ? row[i]?.trim() ?? '' : '')

  const out: LauncherGame[] = []
  const seen = new Set<string>()
  table.slice(1).forEach((row, n) => {
    const title = at(row, iName)
    if (!title) return
    let key = at(row, iId) || `${title}::${at(row, iSource)}::${n}`
    if (seen.has(key)) key = `${key}::${n}`
    seen.add(key)
    const score = parseFloat(at(row, iScore))
    const date = at(row, iDate)
    const tags = [...list(at(row, iTags)), ...list(at(row, iCats))]
    out.push({
      key,
      title,
      minutes: playtimeMinutes(at(row, iTime)),
      status: STATUS[at(row, iStatus).toLowerCase()],
      rating: Number.isFinite(score) && score > 0 ? Math.round((score / 20) * 2) / 2 : undefined,
      stores: list(at(row, iSource)),
      platforms: list(at(row, iPlatform)),
      genres: list(at(row, iGenres)),
      developers: list(at(row, iDevs)),
      publishers: list(at(row, iPubs)),
      tags: [...new Set(tags)],
      releaseDate: /^\d{4}$/.test(date) ? `${date}-07-01` : date || undefined,
      favorite: /^(true|yes|1)$/i.test(at(row, iFav)),
    })
  })
  return out
}
