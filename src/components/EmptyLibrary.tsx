import type { CategoryId } from '../types'
import type { ToolId } from '../app/tools'
import { t } from '../i18n'
import { CategoryIcon } from '../icons'
import ServiceLogo, { type ServiceName } from './ServiceLogo'

interface Importer { tool: ToolId; service: ServiceName; label: string }

const CSV: Importer = { tool: 'genericImport', service: 'csv', label: 'Excel / CSV / Notion / Obsidian / TXT' }
const MAL: Importer = { tool: 'mal', service: 'mal', label: 'MyAnimeList / AniList' }
const MIHON: Importer = { tool: 'appsImport', service: 'mihon', label: 'Mihon / Tachiyomi' }
const READING_SERVER: Importer = { tool: 'readingServer', service: 'komga', label: 'Komga / Kavita' }
const TRAKT: Importer = { tool: 'traktImport', service: 'trakt', label: 'Trakt.tv' }
const IMDB: Importer = { tool: 'imdb', service: 'imdb', label: 'IMDb' }
const MEDIA_SERVER: Importer = { tool: 'mediaServer', service: 'plex', label: 'Plex / Jellyfin / Kodi' }

const IMPORTERS_FOR: Record<CategoryId, Importer[]> = {
  videojuegos: [
    { tool: 'steam', service: 'steam', label: 'Steam profile' },
    { tool: 'installScan', service: 'steam', label: 'Installed games (Steam / GOG / Epic)' },
    { tool: 'gogGalaxy', service: 'gog', label: 'GOG Galaxy' },
    { tool: 'playnite', service: 'csv', label: 'Playnite' },
    { tool: 'backloggd', service: 'backloggd', label: 'Backloggd' },
  ],
  peliculas: [{ tool: 'letterboxd', service: 'letterboxd', label: 'Letterboxd' }, IMDB, TRAKT, MEDIA_SERVER],
  series: [{ tool: 'serializd', service: 'serializd', label: 'Serializd' }, TRAKT, IMDB, MEDIA_SERVER],
  anime: [MAL, { tool: 'appsImport', service: 'yamtrack', label: 'Yamtrack' }],
  donghua: [MAL],
  manga: [MAL, MIHON, READING_SERVER],
  manhwa: [MAL, MIHON, READING_SERVER],
  manhua: [MAL, MIHON, READING_SERVER],
  comics_west: [READING_SERVER],
  light_novels: [],
  figures: [],
  tcg_cards: [],
  board_games: [{ tool: 'bggImport', service: 'bgg', label: 'BoardGameGeek' }, { tool: 'bgStatsImport', service: 'bgstats', label: 'BG Stats' }],
  libros: [
    { tool: 'storyGraph', service: 'goodreads', label: 'Goodreads' },
    { tool: 'storyGraph', service: 'storygraph', label: 'StoryGraph' },
    { tool: 'hardcoverImport', service: 'hardcover', label: 'Hardcover' },
    { tool: 'calibre', service: 'calibre', label: 'Calibre library' },
    { tool: 'kobo', service: 'kobo', label: 'Kobo' },
    { tool: 'koreader', service: 'koreader', label: 'KOReader' },
  ],
  visual_novels: [{ tool: 'vndbImport', service: 'vndb', label: 'VNDB list' }],
  musica: [
    { tool: 'spotify', service: 'spotify', label: 'Spotify library' },
    { tool: 'appleMusic', service: 'apple', label: 'Apple Music library' },
    { tool: 'lastFm', service: 'lastfm', label: 'Last.fm sync (API)' },
    { tool: 'listenBrainz', service: 'listenbrainz', label: 'ListenBrainz' },
    { tool: 'musicScan', service: 'musicbrainz', label: 'Local music folder' },
    { tool: 'discogsImport', service: 'discogs', label: 'Discogs collection' },
  ],
}

export default function EmptyLibrary({ categoryId, label, singular, onAdd, onOpenTool }: {
  categoryId: CategoryId
  label: string
  singular: string
  onAdd: () => void
  onOpenTool: (tool: ToolId) => void
}) {
  const importers = [...(IMPORTERS_FOR[categoryId] ?? []), CSV]
  return (
    <div className="empty-state">
      <div className="empty-state-icon"><CategoryIcon id={categoryId} /></div>
      <h3>{t('Your {label} library is empty', { label: label.toLowerCase() })}</h3>
      <p>{t('Add your first {singular}, or bring your list from where you kept it.', { singular })}</p>
      {categoryId === 'light_novels' && <p className="hint">{t('Web novels go here too: set Format to Web Novel when you add one.')}</p>}
      <button type="button" className="add-btn" onClick={onAdd}>{t('+ Add {singular}', { singular })}</button>
      <div className="empty-state-imports">
        <span className="empty-state-imports-label">{t('Import from')}</span>
        {importers.map((i) => (
          <button key={`${i.tool}-${i.service}`} type="button" className="secondary-btn importer-btn" onClick={() => onOpenTool(i.tool)}>
            <ServiceLogo service={i.service} /><span>{t(i.label)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
