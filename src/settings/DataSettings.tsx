import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from 'react'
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

export default function DataSettings({ pickFolder, settings, setSettings, items, musicArtists, smartLists, setSmartLists, setToast, askConfirm, exportScope, setExportScope, exporting, setExporting, includeKeysInExport, setIncludeKeysInExport, handleExport, handleExportEncrypted, handleImportBackup, handleImportFile, importInputRef, settingsFileInputRef, saveExportInApp, openTool }: Props) {
  return (
    <>
      <div className="settings-section-title">{t('Backup & restore')}</div>
      <div className="field-group">
        <label>{t('Manual backup')}</label>
        <div className="settings-actions">
          <button type="button" className="secondary-btn" onClick={handleExport}>{t('⬇ Export backup')}</button>
          <button type="button" className="secondary-btn" onClick={handleExportEncrypted}>{t('Export encrypted backup')}</button>
          <button type="button" className="secondary-btn" onClick={handleImportBackup}>{t('⬆ Import backup')}</button>
          <button type="button" className="secondary-btn" onClick={async () => {
            const dir = await pickFolder(t('Pick the assets folder from your other Omnio install'))
            if (!dir) return
            const r = await window.ipcRenderer.invoke('storage:import-assets-from', dir) as { ok: boolean; copied?: number; error?: string }
            if (r?.ok) setToast(t('Copied {copied} asset files into this install', { copied: r.copied ?? 0 }))
            else setToast(t('Assets import failed: {error}', { error: r?.error ?? 'unknown' }))
          }}>{t('⬆ Import assets folder…')}</button>
          <input type="file" accept="application/json" ref={importInputRef} style={{ display: 'none' }} onChange={handleImportFile} />
        </div>
        <p className="hint">{t('Save your library as a single JSON file, or restore one you exported earlier. When migrating between installs (portable ↔ NSIS, dev ↔ portable) also use')}{' '}<strong>{t('Import assets folder')}</strong>{' '}{t('to copy the images so covers keep resolving.')}{' '}{t('The encrypted backup is the same file locked with a password, safe to keep in the cloud; Import backup asks for the password when it opens one.')}</p>
      </div>
      <div className="field-group">
        <label>{t('Scheduled auto-backup')}</label>
        <div className="field-row">
          <div className="field-group compact">
            <label>{t('Interval')}</label>
            <select
              value={settings.autoBackupInterval ?? 'off'}
              onChange={(e) => setSettings((s) => ({ ...s, autoBackupInterval: e.target.value as 'off' | 'daily' | 'weekly' }))}
            >
              <option value="off">{t('Off')}</option>
              <option value="daily">{t('Daily')}</option>
              <option value="weekly">{t('Weekly')}</option>
            </select>
          </div>
          <div className="field-group compact" style={{ flex: 1 }}>
            <label>{t('Destination folder')}</label>
            <div className="settings-actions">
              <button type="button" className="secondary-btn" onClick={async () => {
                const dir = await pickFolder(t('Pick a folder for automatic backups'), settings.autoBackupTarget)
                if (dir) setSettings((s) => ({ ...s, autoBackupTarget: dir }))
              }}>{settings.autoBackupTarget ? t('Change folder…') : t('Pick folder…')}</button>
              {settings.autoBackupTarget && (
                <button type="button" className="secondary-btn" onClick={() => setSettings((s) => ({ ...s, autoBackupTarget: undefined }))}>{t('Clear')}</button>
              )}
            </div>
            {settings.autoBackupTarget && <p className="hint" style={{ marginTop: 4 }}><code>{settings.autoBackupTarget}</code></p>}
          </div>
        </div>
        <p className="hint">
          {t('Copies the whole')}{' '}<code>data/</code> + <code>assets/</code>{' '}{t('tree to the destination on the chosen cadence — same routine as the Remote backup button, but automatic. The app checks hourly while running and fires the copy when enough time has passed since the last one. Great for pointing at a Dropbox / OneDrive / Syncthing folder that already syncs to another machine. Last auto-backup: {date}.', { date: settings.autoBackupLastAt ? new Date(settings.autoBackupLastAt).toLocaleString(locale()) : 'never' })}
        </p>
      </div>
      <div className="field-group">
        <label>{t('Automatic snapshots')}</label>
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
      </div>
      <div className="field-group">
        <label>{t('Remote backup')}</label>
        <div className="settings-actions">
          <button type="button" className="secondary-btn" onClick={async () => {
            const dir = await pickFolder(t('Choose a folder inside Dropbox / OneDrive / Drive'))
            if (!dir) return
            const r = await window.ipcRenderer.invoke('storage:copy-data-to', dir)
            if (r?.ok) setToast(t('Copied {files} files to {path}', { files: r.files, path: r.path }))
            else setToast(t('Backup failed: {error}', { error: r?.error ?? 'unknown' }))
          }}>{t('Copy library to folder…')}</button>
        </div>
        <p className="hint">{t('Pick a folder inside your cloud storage (Dropbox, OneDrive, Google Drive) — Omnio writes a timestamped copy of')}{' '}<code>data/</code> {t('and')} <code>assets/</code>{' '}{t('there and the cloud service handles the upload.')}</p>
      </div>

      <div className="settings-section-title">{t('Import & share')}</div>
      <div className="field-group">
        <label>{t('Import from other trackers')}</label>
        <div className="settings-actions">
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('mal')}><ServiceLogo service="mal" /><span>{t('MyAnimeList / AniList')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('genericImport')}><ServiceLogo service="csv" /><span>{t('Excel / CSV / Notion / Obsidian / TXT')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('steam')}><ServiceLogo service="steam" /><span>{t('Steam profile')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('letterboxd')}><ServiceLogo service="letterboxd" /><span>{t('Letterboxd')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('backloggd')}><ServiceLogo service="backloggd" /><span>{t('Backloggd')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('serializd')}><ServiceLogo service="serializd" /><span>{t('Serializd')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('spotify')}><ServiceLogo service="spotify" /><span>{t('Spotify library')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('highlightsImport')}><ServiceLogo service="kindle" /><span>{t('Kindle highlights')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('lastfmImport')}><ServiceLogo service="lastfm" /><span>{t('Last.fm scrobbles (CSV)')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('lastFm')}><ServiceLogo service="lastfm" /><span>{t('Last.fm sync (API)')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('musicScan')}><ServiceLogo service="musicbrainz" /><span>{t('Local music folder')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('traktImport')}><ServiceLogo service="trakt" /><span>{t('Trakt.tv')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('vndbImport')}><ServiceLogo service="vndb" /><span>{t('VNDB list')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('discogsImport')}><ServiceLogo service="discogs" /><span>{t('Discogs collection')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('storyGraph')}><ServiceLogo service="goodreads" /><span>{t('Goodreads')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('storyGraph')}><ServiceLogo service="storygraph" /><span>{t('StoryGraph')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('imdb')}><ServiceLogo service="imdb" /><span>{t('IMDb')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('rym')}><ServiceLogo service="rym" /><span>{t('RateYourMusic')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('discographyChecker')}><ServiceLogo service="musicbrainz" /><span>{t('Music discography check')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('installScan')}><ServiceLogo service="steam" /><span>{t('Installed games (Steam / GOG / Epic)')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('appsImport')}><ServiceLogo service="yamtrack" /><span>{t('Yamtrack')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={() => openTool('appsImport')}><ServiceLogo service="tonkatsu" /><span>{t('Tonkatsu Box')}</span></button>
        </div>
        <p className="hint">{t('Steam import reads a public profile via the community XML endpoint — no API key. Letterboxd accepts the CSVs from your account export (Settings → Data → Export on letterboxd.com). Kindle highlights import parses')}{' '}<code>{t('My Clippings.txt')}</code>{' '}{t('from your Kindle\'s')}{' '}<code>documents/</code>{' '}{t('folder and attaches each highlight to a matching book (or creates one). Playtime and status pre-fill; open each item afterwards to fetch cover + metadata via IGDB or SteamGridDB / TMDb.')}</p>
      </div>
      <div className="field-group">
        <label>{t('Export to other trackers')}</label>
        <div className="settings-actions">
          <button type="button" className="secondary-btn importer-btn" onClick={async () => {
            const { buildAnimeMalXml, downloadBlob } = await import('../MalExporter')
            downloadBlob('omnio-anime.xml', 'application/xml', buildAnimeMalXml(items))
          }}><ServiceLogo service="mal" /><span>{t('Export Anime (MAL XML)')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={async () => {
            const { buildMangaMalXml, downloadBlob } = await import('../MalExporter')
            downloadBlob('omnio-manga.xml', 'application/xml', buildMangaMalXml(items))
          }}><ServiceLogo service="mal" /><span>{t('Export Manga (MAL XML)')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={async () => {
            const { letterboxdCsv } = await import('../utils/trackerExports')
            const { csv, count } = letterboxdCsv(items)
            if (count === 0) { setToast(t('No watched or rated movies to export.')); return }
            await saveExportInApp(csv, 'omnio-letterboxd', 'csv', 'CSV')
          }}><ServiceLogo service="letterboxd" /><span>{t('Export Movies (Letterboxd CSV)')}</span></button>
          <button type="button" className="secondary-btn importer-btn" onClick={async () => {
            const { goodreadsCsv } = await import('../utils/trackerExports')
            const { csv, count } = goodreadsCsv(items)
            if (count === 0) { setToast(t('No books to export.')); return }
            await saveExportInApp(csv, 'omnio-goodreads', 'csv', 'CSV')
          }}><ServiceLogo service="goodreads" /><span>{t('Export Books (Goodreads CSV)')}</span></button>
        </div>
        <p className="hint">{t('Letterboxd: Settings → Import & Export → Import your data, takes the watched movies with rating, date, tags and review. Goodreads: My Books → Import and export → Import, takes every book on its shelf with rating, dates and review.')}</p>
        <p className="hint">{t('Bulk-load titles from other places. MAL/AniList uses the XML export; the generic importer takes an .xlsx, .csv (including Notion database exports), .tsv or .txt file with one title per line.')}</p>
      </div>
      <div className="field-group">
        <label>{t('Settings file')}</label>
        <p className="hint">{t('Move your setup to another computer: theme, Home layout, card fields, shortcuts, templates, custom fields, tag tree and smart lists. Your library itself isn\'t included — use a backup for that.')}</p>
        <div className="upload-row">
          <label className="settings-check">
            <input type="checkbox" checked={includeKeysInExport} onChange={(e) => setIncludeKeysInExport(e.target.checked)} />
            {t('Include API keys and proxy')}
          </label>
          <button type="button" className="secondary-btn" onClick={() => void saveExportInApp(
            JSON.stringify(buildSettingsFile(settings, smartLists, includeKeysInExport), null, 2),
            'omnio-settings', 'json', 'settings',
          )}>{t('Export settings…')}</button>
          <button type="button" className="secondary-btn" onClick={() => settingsFileInputRef.current?.click()}>{t('Import settings…')}</button>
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
        {includeKeysInExport && <p className="hint">{t('Keep that file private: anyone with it can use your API keys.')}</p>}
      </div>
      <div className="field-group">
        <label>{t('Share your library')}</label>
        <div className="settings-actions">
          <button type="button" className="secondary-btn" onClick={() => openTool('wrapped')}>{t('Yearly wrapped')}</button>
          <button type="button" className="secondary-btn" onClick={() => openTool('coverWall')}>{t('Cover wall export')}</button>
          <button type="button" className="secondary-btn" onClick={() => openTool('shareImage')}>{t('Share an image')}</button>
          <button type="button" className="secondary-btn" onClick={() => openTool('catalogPdf')}>{t('PDF catalog')}</button>
          <select value={exportScope} onChange={(e) => setExportScope(e.target.value)} style={{ maxWidth: 200 }}>
            <option value="all">{t('All libraries')}</option>
            {CATEGORIES.filter((c) => !settings.enabledCategories || settings.enabledCategories.includes(c.id)).map((c) => (
              <option key={c.id} value={c.id}>{t('{label} only', { label: c.label })}</option>
            ))}
          </select>
          <button type="button" className="secondary-btn" disabled={exporting} onClick={async () => {
            const dir = await pickFolder(t('Choose where to export your Omnio site'), settings.lastExportFolder)
            if (!dir) return
            setExporting(true)
            const scopedItems = exportScope === 'all' ? items : items.filter((i) => i.categoryId === exportScope)
            const scopedArtists = exportScope === 'musica' || exportScope === 'all' ? musicArtists : []
            const scopeLabel = exportScope === 'all' ? t('My Omnio Library') : t('My {label} library', { label: CATEGORIES.find((c) => c.id === exportScope)?.label ?? '' })
            const html = buildStaticSiteHtml(scopedItems, scopedArtists, scopeLabel)
            const { buildRssFeed } = await import('../utils/rssFeed')
            const r = await window.ipcRenderer.invoke('export:site', dir, html, buildRssFeed(scopedItems, scopeLabel).xml)
            setExporting(false)
            if (r?.ok) { setToast(t('Exported to {path}', { path: r.path })); setSettings((s) => ({ ...s, lastExportFolder: dir })) }
            else setToast(t('Export failed: {error}', { error: r?.error ?? 'unknown' }))
          }}>{exporting ? t('Exporting…') : t('Export as HTML')}</button>
          <button type="button" className="secondary-btn" disabled={exporting} onClick={async () => {
            const dir = await pickFolder(t('Choose where to save the CSV files'), settings.lastExportFolder)
            if (!dir) return
            setExporting(true)
            const scopedItems = exportScope === 'all' ? items : items.filter((i) => i.categoryId === exportScope)
            const scopedArtists = exportScope === 'musica' || exportScope === 'all' ? musicArtists : []
            const files = buildCsvExports(scopedItems, scopedArtists, exportScope)
            const fileCount = Object.keys(files).length
            if (fileCount === 0) { setExporting(false); setToast(t('Nothing to export')); return }
            const r = await window.ipcRenderer.invoke('export:csv', dir, files)
            setExporting(false)
            if (r?.ok) { setToast(plural(r.count, 'Wrote {n} CSV file to {path}', 'Wrote {n} CSV files to {path}', { path: r.path })); setSettings((s) => ({ ...s, lastExportFolder: dir })) }
            else setToast(t('Export failed: {error}', { error: r?.error ?? 'unknown' }))
          }}>{t('Export as CSV')}</button>
          <button type="button" className="secondary-btn" disabled={exporting} onClick={async () => {
            const dir = await pickFolder(t('Choose where to save the Markdown notes'), settings.lastExportFolder)
            if (!dir) return
            setExporting(true)
            const scopedItems = exportScope === 'all' ? items : items.filter((i) => i.categoryId === exportScope)
            const scopeLabel = exportScope === 'all' ? t('My Omnio Library') : t('My {label} library', { label: CATEGORIES.find((c) => c.id === exportScope)?.label ?? '' })
            const { buildMarkdownVault } = await import('../utils/markdownVault')
            const r = await window.ipcRenderer.invoke('export:vault', dir, buildMarkdownVault(scopedItems, scopeLabel))
            setExporting(false)
            if (r?.ok) { setToast(plural(r.count, 'Wrote {n} note to {path}', 'Wrote {n} notes to {path}', { path: r.path })); setSettings((s) => ({ ...s, lastExportFolder: dir })) }
            else setToast(t('Export failed: {error}', { error: r?.error ?? 'unknown' }))
          }}>{t('Export as Markdown')}</button>
        </div>
        <p className="hint">{t('Wrapped is a year-in-review view. HTML export builds a standalone')}{' '}<code>index.html</code>{' '}{t('and copies your')}{' '}<code>assets/</code>{' '}{t('folder — send the folder to a friend and it just opens. CSV export drops one file per category so spreadsheets/BI tools can round-trip your library. Scope defaults to the whole library; pick a single library to share just that one.')}{' '}{t('Markdown export writes one note per title in a folder per library; open the folder as an Obsidian vault.')}</p>
      </div>
    </>
  )
}
