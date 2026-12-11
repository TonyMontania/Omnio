// Commands the Ctrl+K palette can run by name: go to a view or library,
// open an importer or a tool, add an item, flip a setting. Matched by
// their words in the interface language and in English, so "steam",
// "importar goodreads" or "spoilers" all find theirs.

import type { ToolId } from '../app/tools'
import { CATEGORIES } from '../categories'
import { t } from '../i18n'

export type PaletteView = 'home' | 'calendar' | 'stats' | 'settings' | 'arcade' | 'gacha' | 'playlists' | 'randomizer'
export type PaletteToggle = 'hideSpoilers' | 'blurAdultCovers' | 'notifyNewEpisodes'

export type CmdKAction =
  | { kind: 'open-library'; categoryId: string; label: string }
  | { kind: 'open-view'; view: PaletteView; label: string }
  | { kind: 'add-item'; categoryId?: string; title: string; label: string }
  | { kind: 'franchise'; franchise: string; label: string }
  | { kind: 'tool'; tool: ToolId; label: string }
  | { kind: 'toggle'; setting: PaletteToggle; on: boolean; label: string }

export interface PaletteState {
  hideSpoilers?: boolean
  blurAdultCovers?: boolean
  notifyNewEpisodes?: boolean
  arcadeEnabled?: boolean
  gachaEnabled?: boolean
}

const IMPORTS: [ToolId, string][] = [
  ['steam', 'Steam profile'], ['installScan', 'Installed games (Steam / GOG / Epic)'], ['gogGalaxy', 'GOG Galaxy'], ['playnite', 'Playnite'], ['backloggd', 'Backloggd'],
  ['letterboxd', 'Letterboxd'], ['imdb', 'IMDb'], ['traktImport', 'Trakt.tv'], ['mediaServer', 'Plex / Jellyfin / Kodi'], ['readingServer', 'Komga / Kavita'], ['serializd', 'Serializd'],
  ['mal', 'MyAnimeList / AniList'], ['vndbImport', 'VNDB list'], ['storyGraph', 'Goodreads or StoryGraph'], ['hardcoverImport', 'Hardcover library'], ['calibre', 'Calibre library'], ['kobo', 'Kobo e-reader'], ['koreader', 'KOReader'], ['bggImport', 'BoardGameGeek collection'], ['bgStatsImport', 'BG Stats export'],
  ['highlightsImport', 'Kindle highlights'], ['spotify', 'Spotify library'], ['appleMusic', 'Apple Music library'], ['lastFm', 'Last.fm sync (API)'], ['listenBrainz', 'ListenBrainz'],
  ['lastfmImport', 'Last.fm scrobbles (CSV)'], ['musicScan', 'Local music folder'], ['discogsImport', 'Discogs collection'],
  ['rym', 'RateYourMusic'], ['appsImport', 'Yamtrack, Tonkatsu Box or Mihon'], ['genericImport', 'Excel / CSV / Notion / Obsidian / TXT'],
]

const TOOLS: [ToolId, string][] = [
  ['dup', 'Find similar titles'], ['audit', 'Data health audit'], ['wrapped', 'Yearly wrapped'],
  ['coverWall', 'Cover wall export'], ['shareImage', 'Share an image'], ['tierLists', 'Tier lists'], ['physicalCollection', 'Physical collection'], ['volumeShelf', 'Physical volumes'], ['pullList', 'Weekly pull list'], ['readingOrders', 'Reading orders'], ['upcomingConcerts', 'Upcoming concerts'], ['recordValue', 'Record value'], ['readingLog', 'Reading log'], ['catalogPdf', 'PDF catalog'], ['genreNormalizer', 'Merge genres'], ['roleNormalizer', 'Merge roles'],
  ['tagHierarchy', 'Tag hierarchy'], ['discographyChecker', 'Music discography check'], ['brokenAssets', 'Broken images'],
]

const VIEWS: [PaletteView, string][] = [
  ['home', 'Home'], ['calendar', 'Release calendar'], ['stats', 'Statistics'], ['playlists', 'Playlists'],
  ['arcade', 'Arcade'], ['gacha', 'Gacha'], ['settings', 'Settings'], ['randomizer', 'Random picker'],
]

const TOGGLES: [PaletteToggle, string][] = [
  ['hideSpoilers', 'Hide spoilers'], ['blurAdultCovers', 'Blur adult covers'], ['notifyNewEpisodes', 'Desktop notifications for new episodes and chapters'],
]

interface Command { action: CmdKAction; words: string }

const fold = (s: string) => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')

/** Every command, with the words it answers to. */
export function allCommands(state: PaletteState = {}): Command[] {
  const out: Command[] = []
  const add = (action: CmdKAction, ...english: string[]) => out.push({ action, words: fold([action.label, ...english].join(' ')) })
  for (const [view, name] of VIEWS) {
    if (view === 'arcade' && state.arcadeEnabled === false) continue
    if (view === 'gacha' && state.gachaEnabled === false) continue
    add({ kind: 'open-view', view, label: t('Go to {place}', { place: t(name) }) }, 'go to open', name)
  }
  for (const c of CATEGORIES) add({ kind: 'open-library', categoryId: c.id, label: t('Open {label} library', { label: c.label }) }, 'open library', c.id)
  add({ kind: 'add-item', title: '', label: t('Add an item to this library') }, 'add new item create')
  for (const [tool, name] of IMPORTS) add({ kind: 'tool', tool, label: t('Import from {source}', { source: t(name) }) }, 'import', name)
  for (const [tool, name] of TOOLS) add({ kind: 'tool', tool, label: t(name) }, 'tool', name)
  for (const [setting, name] of TOGGLES) {
    const on = !state[setting]
    add({ kind: 'toggle', setting, on, label: on ? t('Turn on: {setting}', { setting: t(name) }) : t('Turn off: {setting}', { setting: t(name) }) }, on ? 'turn on enable' : 'turn off disable', name)
  }
  return out
}

/** Commands whose words contain every word of the query. */
export function matchCommands(query: string, state?: PaletteState): CmdKAction[] {
  const terms = fold(query).split(/\s+/).filter(Boolean)
  const commands = allCommands(state)
  if (terms.length === 0) return commands.map((c) => c.action)
  return commands.filter((c) => terms.every((w) => c.words.includes(w))).map((c) => c.action)
}
