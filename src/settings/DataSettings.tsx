import type { ChangeEvent, Dispatch, ReactNode, RefObject, SetStateAction } from 'react'
import BackupList from '../BackupList'
import { buildCsvExports } from '../CsvExporter'
import { type Settings } from '../app/settings'
import { type ToolId } from '../app/tools'
import { CATEGORIES } from '../categories'
import ServiceLogo from '../components/ServiceLogo'
import { buildStaticSiteHtml } from '../exportSite'
import { locale, plural, t } from '../i18n'
import { type AnyItem, type MusicArtist } from '../types'
import { type SmartList } from '../types/smartLists'
import { buildSettingsFile, mergeImportedSettings, mergeSmartLists, parseSettingsFile } from '../utils/settingsTransfer'
import { SettingsGroup, SettingsRow } from './SettingsLayout'

interface Props {
  pickFolder: (title: string, start?: string) => Promise<string | null>
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  items: AnyItem[]
  musicArtists: MusicArtist[]
  smartLists: SmartList[]
  setSmartLists: Dispatch<SetStateAction<SmartList[]>>
  setToast: (message: string) => void
  askConfirm: (message: string, onConfirm: () => void, suppressible?: boolean, onCancel?: () => void) => void
  exportScope: string
  setExportScope: (scope: string) => void
  exporting: boolean
  setExporting: (busy: boolean) => void
  includeKeysInExport: boolean
  setIncludeKeysInExport: (include: boolean) => void
  handleExport: () => void
  handleExportEncrypted: () => void
  handleImportBackup: () => Promise<void>
  handleImportFile: (e: ChangeEvent<HTMLInputElement>) => void
  importInputRef: RefObject<HTMLInputElement>
  settingsFileInputRef: RefObject<HTMLInputElement>
  saveExportInApp: (body: string, suggestedName: string, extension: string, filterLabel: string) => Promise<void>
  openTool: (id: ToolId) => void
}

type Service = Parameters<typeof ServiceLogo>[0]['service']

/** A button with a service's logo, laid out in a tidy grid. */
function Tile({ service, label, onClick }: { service: Service; label: string; onClick: () => void }) {
  return <button type="button" className="secondary-btn importer-btn" onClick={onClick}><ServiceLogo service={service} /><span>{label}</span></button>
}
const Tiles = ({ children }: { children: ReactNode }) => <div className="tool-tiles">{children}</div>

export default function DataSettings({ pickFolder, settings, setSettings, items, musicArtists, smartLists, setSmartLists, setToast, askConfirm, exportScope, setExportScope, exporting, setExporting, includeKeysInExport, setIncludeKeysInExport, handleExport, handleExportEncrypted, handleImportBackup, handleImportFile, importInputRef, settingsFileInputRef, saveExportInApp, openTool }: Props) {
  const scoped = () => exportScope === 'all' ? items : items.filter((i) => i.categoryId === exportScope)
  const scopeLabel = () => exportScope === 'all' ? t('My Omnio Library') : t('My {label} library', { label: CATEGORIES.find((c) => c.id === exportScope)?.label ?? '' })

  return (
    <>
      <SettingsGroup title={t('Backup & restore')}>
        <SettingsRow
          label={t('Manual backup')}
          hint={<>{t('Save your library as a single JSON file, or restore one you exported earlier.')}{' '}{t('The encrypted backup is the same file locked with a password, safe to keep in the cloud; Import backup asks for the password when it opens one.')}</>}
        >
          <div className="settings-actions">
            <button type="button" className="secondary-btn" onClick={handleExport}>{t('Export backup')}</button>
            <button type="button" className="secondary-btn" onClick={handleExportEncrypted}>{t('Export encrypted backup')}</button>
            <button type="button" className="secondary-btn" onClick={handleImportBackup}>{t('Import backup')}</button>
            <input type="file" accept="application/json" ref={importInputRef} style={{ display: 'none' }} onChange={handleImportFile} />
          </div>
        </SettingsRow>
        <SettingsRow
          label={t('Scheduled auto-backup')}
          hint={<>
            {t('Copies your library and its images to a folder on a schedule, checked every hour while Omnio is open. A folder that Dropbox, OneDrive or Syncthing already syncs keeps a copy on another machine too.')}
            {' '}{t('Last auto-backup: {date}.', { date: settings.autoBackupLastAt ? new Date(settings.autoBackupLastAt).toLocaleString(locale()) : t('never') })}
          </>}
          control={
            <select
              aria-label={t('Interval')}
              value={settings.autoBackupInterval ?? 'off'}
              onChange={(e) => setSettings((s) => ({ ...s, autoBackupInterval: e.target.value as 'off' | 'daily' | 'weekly' }))}
            >
              <option value="off">{t('Off')}</option>
              <option value="daily">{t('Daily')}</option>
              <option value="weekly">{t('Weekly')}</option>
            </select>
          }
        >
          <div className="settings-actions settings-folder">
            {settings.autoBackupTarget
              ? <code className="settings-folder-path" title={settings.autoBackupTarget}>{settings.autoBackupTarget}</code>
              : <span className="settings-row-note">{t('No folder chosen yet.')}</span>}
            <button type="button" className="secondary-btn" onClick={async () => {
              const dir = await pickFolder(t('Pick a folder for automatic backups'), settings.autoBackupTarget)
              if (dir) setSettings((s) => ({ ...s, autoBackupTarget: dir }))
            }}>{settings.autoBackupTarget ? t('Change folder…') : t('Pick folder…')}</button>
            {settings.autoBackupTarget && (
              <button type="button" className="ghost-btn" onClick={() => setSettings((s) => ({ ...s, autoBackupTarget: undefined }))}>{t('Clear')}</button>
            )}
          </div>
        </SettingsRow>
        <SettingsRow
          label={t('Copy to a cloud folder now')}
          hint={<>{t('Pick a folder inside your cloud storage (Dropbox, OneDrive, Google Drive) — Omnio writes a timestamped copy of')}{' '}<code>data/</code> {t('and')} <code>assets/</code>{' '}{t('there and the cloud service handles the upload.')}</>}
          control={
            <button type="button" className="secondary-btn" onClick={async () => {
              const dir = await pickFolder(t('Choose a folder inside Dropbox / OneDrive / Drive'))
              if (!dir) return
              const r = await window.ipcRenderer.invoke('storage:copy-data-to', dir)
              if (r?.ok) setToast(t('Copied {files} files to {path}', { files: r.files, path: r.path }))
              else setToast(t('Backup failed: {error}', { error: r?.error ?? 'unknown' }))
            }}>{t('Copy library to folder…')}</button>
          }
        />
        <SettingsRow
          label={t('Images from another install')}
          hint={t('Moving between installs (portable, installer, another PC)? After importing the backup, bring the images too so covers keep showing.')}
          control={
            <button type="button" className="secondary-btn" onClick={async () => {
              const dir = await pickFolder(t('Pick the assets folder from your other Omnio install'))
              if (!dir) return
              const r = await window.ipcRenderer.invoke('storage:import-assets-from', dir) as { ok: boolean; copied?: number; error?: string }
              if (r?.ok) setToast(t('Copied {copied} asset files into this install', { copied: r.copied ?? 0 }))
              else setToast(t('Assets import failed: {error}', { error: r?.error ?? 'unknown' }))
            }}>{t('Import assets folder…')}</button>
          }
        />
        <SettingsRow label={t('Automatic snapshots')}>
          <BackupList
            onRestore={(file) => askConfirm(
              t('Restore {file}? Your current library will be copied to data.pre-restore/ before it\'s replaced. You\'ll need to restart Omnio to see the restored data.', { file: file }),
              async () => {
                const ok = await window.ipcRenderer.invoke('data:restore-backup', file)
                if (ok) setToast(t('Restored — restart Omnio to load the snapshot'))
                else setToast(t('Restore failed'))
              },
            )}
          />
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup
        title={t('Import from other apps')}
        description={t('Bring your lists over from where you kept them. Each importer shows what it found before adding anything; open a title afterwards to fetch its cover and details.')}
      >
        <SettingsRow label={t('Any library')} hint={t('An .xlsx, .csv (including Notion database exports), .tsv or .txt file with one title per line, or a folder of Obsidian notes.')}>
          <Tiles>
            <Tile service="csv" label={t('Excel / CSV / Notion / Obsidian / TXT')} onClick={() => openTool('genericImport')} />
            <Tile service="yamtrack" label="Yamtrack" onClick={() => openTool('appsImport')} />
            <Tile service="tonkatsu" label="Tonkatsu Box" onClick={() => openTool('appsImport')} />
            <Tile service="mihon" label="Mihon / Tachiyomi" onClick={() => openTool('appsImport')} />
          </Tiles>
        </SettingsRow>
        <SettingsRow label={t('Anime, manga and visual novels')}>
          <Tiles>
            <Tile service="mal" label="MyAnimeList / AniList" onClick={() => openTool('mal')} />
            <Tile service="vndb" label={t('VNDB list')} onClick={() => openTool('vndbImport')} />
            <Tile service="komga" label="Komga" onClick={() => openTool('readingServer')} />
            <Tile service="kavita" label="Kavita" onClick={() => openTool('readingServer')} />
          </Tiles>
        </SettingsRow>
        <SettingsRow label={t('Games')} hint={t('Steam import reads a public profile, no API key needed.')}>
          <Tiles>
            <Tile service="steam" label={t('Steam profile')} onClick={() => openTool('steam')} />
            <Tile service="steam" label={t('Installed games (Steam / GOG / Epic)')} onClick={() => openTool('installScan')} />
            <Tile service="gog" label="GOG Galaxy" onClick={() => openTool('gogGalaxy')} />
            <Tile service="csv" label="Playnite" onClick={() => openTool('playnite')} />
            <Tile service="backloggd" label="Backloggd" onClick={() => openTool('backloggd')} />
          </Tiles>
        </SettingsRow>
        <SettingsRow label={t('Movies and series')} hint={t('Letterboxd takes the CSVs from your account export (Settings → Data → Export on letterboxd.com).')}>
          <Tiles>
            <Tile service="letterboxd" label="Letterboxd" onClick={() => openTool('letterboxd')} />
            <Tile service="trakt" label="Trakt.tv" onClick={() => openTool('traktImport')} />
            <Tile service="plex" label="Plex" onClick={() => openTool('mediaServer')} />
            <Tile service="jellyfin" label="Jellyfin / Emby" onClick={() => openTool('mediaServer')} />
            <Tile service="kodi" label="Kodi" onClick={() => openTool('mediaServer')} />
            <Tile service="imdb" label="IMDb" onClick={() => openTool('imdb')} />
            <Tile service="serializd" label="Serializd" onClick={() => openTool('serializd')} />
          </Tiles>
        </SettingsRow>
        <SettingsRow label={t('Books')} hint={<>{t('Kindle highlights reads')}{' '}<code>My Clippings.txt</code>{' '}{t('and attaches each highlight to its book, creating the book if needed.')}</>}>
          <Tiles>
            <Tile service="goodreads" label="Goodreads" onClick={() => openTool('storyGraph')} />
            <Tile service="storygraph" label="StoryGraph" onClick={() => openTool('storyGraph')} />
            <Tile service="hardcover" label="Hardcover" onClick={() => openTool('hardcoverImport')} />
            <Tile service="calibre" label="Calibre" onClick={() => openTool('calibre')} />
            <Tile service="kobo" label="Kobo" onClick={() => openTool('kobo')} />
            <Tile service="koreader" label="KOReader" onClick={() => openTool('koreader')} />
            <Tile service="kindle" label={t('Kindle highlights')} onClick={() => openTool('highlightsImport')} />
          </Tiles>
        </SettingsRow>
        <SettingsRow label={t('Board Games')}>
          <Tiles>
            <Tile service="bgg" label="BoardGameGeek" onClick={() => openTool('bggImport')} />
            <Tile service="bgstats" label="BG Stats" onClick={() => openTool('bgStatsImport')} />
          </Tiles>
        </SettingsRow>
        <SettingsRow label={t('Music')}>
          <Tiles>
            <Tile service="spotify" label={t('Spotify library')} onClick={() => openTool('spotify')} />
            <Tile service="apple" label={t('Apple Music library')} onClick={() => openTool('appleMusic')} />
            <Tile service="lastfm" label={t('Last.fm scrobbles (CSV)')} onClick={() => openTool('lastfmImport')} />
            <Tile service="lastfm" label={t('Last.fm sync (API)')} onClick={() => openTool('lastFm')} />
            <Tile service="listenbrainz" label="ListenBrainz" onClick={() => openTool('listenBrainz')} />
            <Tile service="discogs" label={t('Discogs collection')} onClick={() => openTool('discogsImport')} />
            <Tile service="rym" label="RateYourMusic" onClick={() => openTool('rym')} />
            <Tile service="musicbrainz" label={t('Local music folder')} onClick={() => openTool('musicScan')} />
            <Tile service="musicbrainz" label={t('Music discography check')} onClick={() => openTool('discographyChecker')} />
          </Tiles>
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title={t('Export to other apps')}>
        <SettingsRow
          label={t('Files other trackers can import')}
          hint={t('Letterboxd: Settings → Import & Export → Import your data, takes the watched movies with rating, date, tags and review. Goodreads: My Books → Import and export → Import, takes every book on its shelf with rating, dates and review.')}
        >
          <Tiles>
            <Tile service="mal" label={t('Export Anime (MAL XML)')} onClick={async () => {
              const { buildAnimeMalXml, downloadBlob } = await import('../MalExporter')
              downloadBlob('omnio-anime.xml', 'application/xml', buildAnimeMalXml(items))
            }} />
            <Tile service="mal" label={t('Export Manga (MAL XML)')} onClick={async () => {
              const { buildMangaMalXml, downloadBlob } = await import('../MalExporter')
              downloadBlob('omnio-manga.xml', 'application/xml', buildMangaMalXml(items))
            }} />
            <Tile service="letterboxd" label={t('Export Movies (Letterboxd CSV)')} onClick={async () => {
              const { letterboxdCsv } = await import('../utils/trackerExports')
              const { csv, count } = letterboxdCsv(items)
              if (count === 0) { setToast(t('No watched or rated movies to export.')); return }
              await saveExportInApp(csv, 'omnio-letterboxd', 'csv', 'CSV')
            }} />
            <Tile service="goodreads" label={t('Export Books (Goodreads CSV)')} onClick={async () => {
              const { goodreadsCsv } = await import('../utils/trackerExports')
              const { csv, count } = goodreadsCsv(items)
              if (count === 0) { setToast(t('No books to export.')); return }
              await saveExportInApp(csv, 'omnio-goodreads', 'csv', 'CSV')
            }} />
          </Tiles>
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title={t('Share your library')}>
        <SettingsRow label={t('Images and summaries')} hint={t('A year in review, a wall of covers, a picture of a title, a month or your top 10, tier lists, and a printable catalog.')}>
          <div className="settings-actions">
            <button type="button" className="secondary-btn" onClick={() => openTool('wrapped')}>{t('Yearly wrapped')}</button>
            <button type="button" className="secondary-btn" onClick={() => openTool('coverWall')}>{t('Cover wall export')}</button>
            <button type="button" className="secondary-btn" onClick={() => openTool('shareImage')}>{t('Share an image')}</button>
            <button type="button" className="secondary-btn" onClick={() => openTool('tierLists')}>{t('Tier lists')}</button>
            <button type="button" className="secondary-btn" onClick={() => openTool('catalogPdf')}>{t('PDF catalog')}</button>
          </div>
        </SettingsRow>
        <SettingsRow
          label={t('Export the library as files')}
          hint={<>{t('HTML builds a page you can open in any browser or send to a friend, with an RSS feed. CSV writes one file per library for spreadsheets. Markdown writes one note per title; open the folder as an Obsidian vault.')}</>}
          control={
            <select aria-label={t('What to export')} value={exportScope} onChange={(e) => setExportScope(e.target.value)}>
              <option value="all">{t('All libraries')}</option>
              {CATEGORIES.filter((c) => !settings.enabledCategories || settings.enabledCategories.includes(c.id)).map((c) => (
                <option key={c.id} value={c.id}>{t('{label} only', { label: c.label })}</option>
              ))}
            </select>
          }
        >
          <div className="settings-actions">
            <button type="button" className="secondary-btn" disabled={exporting} onClick={async () => {
              const dir = await pickFolder(t('Choose where to export your Omnio site'), settings.lastExportFolder)
              if (!dir) return
              setExporting(true)
              const scopedItems = scoped()
              const scopedArtists = exportScope === 'musica' || exportScope === 'all' ? musicArtists : []
              const html = buildStaticSiteHtml(scopedItems, scopedArtists, scopeLabel())
              const { buildRssFeed } = await import('../utils/rssFeed')
              const r = await window.ipcRenderer.invoke('export:site', dir, html, buildRssFeed(scopedItems, scopeLabel()).xml)
              setExporting(false)
              if (r?.ok) { setToast(t('Exported to {path}', { path: r.path })); setSettings((s) => ({ ...s, lastExportFolder: dir })) }
              else setToast(t('Export failed: {error}', { error: r?.error ?? 'unknown' }))
            }}>{exporting ? t('Exporting…') : t('Export as HTML')}</button>
            <button type="button" className="secondary-btn" disabled={exporting} onClick={async () => {
              const dir = await pickFolder(t('Choose where to save the CSV files'), settings.lastExportFolder)
              if (!dir) return
              setExporting(true)
              const scopedArtists = exportScope === 'musica' || exportScope === 'all' ? musicArtists : []
              const files = buildCsvExports(scoped(), scopedArtists, exportScope)
              if (Object.keys(files).length === 0) { setExporting(false); setToast(t('Nothing to export')); return }
              const r = await window.ipcRenderer.invoke('export:csv', dir, files)
              setExporting(false)
              if (r?.ok) { setToast(plural(r.count, 'Wrote {n} CSV file to {path}', 'Wrote {n} CSV files to {path}', { path: r.path })); setSettings((s) => ({ ...s, lastExportFolder: dir })) }
              else setToast(t('Export failed: {error}', { error: r?.error ?? 'unknown' }))
            }}>{t('Export as CSV')}</button>
            <button type="button" className="secondary-btn" disabled={exporting} onClick={async () => {
              const dir = await pickFolder(t('Choose where to save the Markdown notes'), settings.lastExportFolder)
              if (!dir) return
              setExporting(true)
              const { buildMarkdownVault } = await import('../utils/markdownVault')
              const r = await window.ipcRenderer.invoke('export:vault', dir, buildMarkdownVault(scoped(), scopeLabel()))
              setExporting(false)
              if (r?.ok) { setToast(plural(r.count, 'Wrote {n} note to {path}', 'Wrote {n} notes to {path}', { path: r.path })); setSettings((s) => ({ ...s, lastExportFolder: dir })) }
              else setToast(t('Export failed: {error}', { error: r?.error ?? 'unknown' }))
            }}>{t('Export as Markdown')}</button>
          </div>
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title={t('Settings file')}>
        <SettingsRow
          label={t('Move your setup to another computer')}
          hint={t('Theme, Home layout, card fields, shortcuts, templates, custom fields, tag tree and smart lists. Your library itself isn\'t included — use a backup for that.')}
        >
          <div className="settings-actions">
            <button type="button" className="secondary-btn" onClick={() => void saveExportInApp(
              JSON.stringify(buildSettingsFile(settings, smartLists, includeKeysInExport), null, 2),
              'omnio-settings', 'json', 'settings',
            )}>{t('Export settings…')}</button>
            <button type="button" className="secondary-btn" onClick={() => settingsFileInputRef.current?.click()}>{t('Import settings…')}</button>
            <label className="settings-check">
              <input type="checkbox" checked={includeKeysInExport} onChange={(e) => setIncludeKeysInExport(e.target.checked)} />
              {t('Include API keys and proxy')}
            </label>
            <input
              ref={settingsFileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                try {
                  const parsed = parseSettingsFile(await file.text())
                  askConfirm(t('Replace your current settings with the ones in this file? Your library and backups stay as they are.'), () => {
                    setSettings((s) => mergeImportedSettings(s, parsed))
                    setSmartLists((lists) => mergeSmartLists(lists, parsed.smartLists))
                    setToast(t('Settings imported'))
                  })
                } catch (err) {
                  setToast((err as Error).message)
                }
              }}
            />
          </div>
          {includeKeysInExport && <p className="settings-row-note">{t('Keep that file private: anyone with it can use your API keys.')}</p>}
        </SettingsRow>
      </SettingsGroup>
    </>
  )
}
