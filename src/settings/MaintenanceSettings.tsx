import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import type { BrokenAsset } from '../app/brokenAssets'
import { type Layout } from '../app/library'
import { DEFAULT_SETTINGS, type Settings } from '../app/settings'
import { type ToolId } from '../app/tools'
import { APP_VERSION } from '../app/updates'
import ReleaseNotes from '../components/ReleaseNotes'
import { plural, t } from '../i18n'
import { type AnyItem, type Collection, type MusicArtist } from '../types'
import { invoke } from '../utils/ipc'

interface Props {
  setSettings: Dispatch<SetStateAction<Settings>>
  setItems: Dispatch<SetStateAction<AnyItem[]>>
  setCollections: Dispatch<SetStateAction<Collection[]>>
  setMusicArtists: Dispatch<SetStateAction<MusicArtist[]>>
  setLayout: Dispatch<SetStateAction<Layout>>
  skipHistoryRef: MutableRefObject<boolean>
  setBrokenAssets: (list: BrokenAsset[]) => void
  setToast: (message: string) => void
  askConfirm: (message: string, onConfirm: () => void, suppressible?: boolean, onCancel?: () => void) => void
  handleWipeAll: () => void
  openTool: (id: ToolId) => void
}

export default function MaintenanceSettings({ setSettings, setItems, setCollections, setMusicArtists, setLayout, skipHistoryRef, setBrokenAssets, setToast, askConfirm, handleWipeAll, openTool }: Props) {
  return (
    <>
      <div className="settings-section-title">{t('Maintenance')}</div>
      {/* Grouped as three sub-sections so 9 buttons + hints
          don't read as a wall. Each row is a compact card:
          title + one-line description on the left, action
          on the right, so the whole tab fits without a
          second scroll for most users. */}
      <div className="maintenance-group">
        <div className="maintenance-group-title">{t('Cleanup & organization')}</div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Find duplicates')}</h4>
            <p>{t('Fuzzy-matches titles across every library and lets you merge or delete duplicates.')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={() => openTool('dup')}>{t('Find similar titles')}</button>
        </div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Genre normalizer')}</h4>
            <p>{t('Merge variants that spell the same concept differently ("Sci-Fi" / "Science Fiction" / "Ciencia ficción"). Applies only to')}{' '}<code>{t('genres[]')}</code>; <code>{t('tags[]')}</code> untouched.</p>
          </div>
          <button type="button" className="secondary-btn" onClick={() => openTool('genreNormalizer')}>{t('Merge genres')}</button>
        </div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Role normalizer')}</h4>
            <p>{t('Same idea for band-member roles across every Music Artist — keeps the band-timeline color palette consistent.')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={() => openTool('roleNormalizer')}>{t('Merge roles')}</button>
        </div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Tag hierarchy')}</h4>
            <p>{t('Nest tags under a parent (e.g.')}{' '}<code>{t('jrpg → turn-based')}</code>{t('). Selecting the parent in Filters matches every descendant; item cards still show the leaf tag.')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={() => openTool('tagHierarchy')}>{t('Edit hierarchy')}</button>
        </div>
      </div>

      <div className="maintenance-group">
        <div className="maintenance-group-title">{t('Data integrity')}</div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Audit incomplete items')}</h4>
            <p>{t('Diagnostic scan — reports which core fields are missing per library (cover, rating, status, authors / developers, release year…). Non-destructive.')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={() => openTool('audit')}>{t('Scan items')}</button>
        </div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Find broken covers')}</h4>
            <p>{t('Lists every')}{' '}<code>cover</code> / <code>banner</code> / <code>logo</code> / <code>volume</code> / <code>photo</code>{' '}{t('whose file is missing on disk. Pick and clear the reference to re-fetch cleanly.')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={async () => {
            const r = await window.ipcRenderer.invoke('storage:audit-broken-assets') as { ok: boolean; broken?: { itemId: string; itemTitle: string; category: string; field: string; rel: string }[]; error?: string }
            if (!r?.ok) { setToast(t('Audit failed: {error}', { error: r?.error ?? 'unknown' })); return }
            const broken = r.broken ?? []
            setBrokenAssets(broken)
            openTool('brokenAssets')
          }}>{t('Scan files')}</button>
        </div>
      </div>

      <div className="maintenance-group">
        <div className="maintenance-group-title">{t('Asset maintenance')}</div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Rename all assets to titles')}</h4>
            <p>{t('Sweeps')}{' '}<code>assets/</code>{' '}{t('and renames every file to')}{' '}<code>{t('[title] [kind].ext')}</code>{t('. Handy after upgrading from an old UUID-named build.')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={async () => {
            const r = await window.ipcRenderer.invoke('storage:rename-all-assets') as { ok: boolean; renamed?: number; rewrites?: { from: string; to: string }[]; error?: string }
            if (!r?.ok) { setToast(t('Rename failed: {error}', { error: r?.error ?? 'unknown' })); return }
            const rewrites = r.rewrites ?? []
            if (rewrites.length === 0) { setToast(t('All assets already use title-based names')); return }
            const map = new Map(rewrites.map((x) => [x.from, x.to]))
            const swap = (v: string | undefined) => (v && map.has(v) ? map.get(v)! : v)
            skipHistoryRef.current = true
            setItems((list) => list.map((it) => ({
              ...it,
              cover: swap(it.cover),
              bannerImage: swap(it.bannerImage),
              bannerImage2: swap(it.bannerImage2),
              logoImage: swap(it.logoImage),
              volumeCovers: it.volumeCovers?.map((v) => ({ ...v, cover: swap(v.cover) ?? v.cover })),
              singleCovers: it.singleCovers?.map((s) => ({ ...s, cover: swap(s.cover) ?? s.cover })),
              editions: it.editions?.map((e) => ({ ...e, cover: swap(e.cover) ?? e.cover })),
              bundleContents: it.bundleContents?.map((b) => ({ ...b, cover: swap(b.cover) ?? b.cover })),
              dlcList: it.dlcList?.map((d) => ({ ...d, cover: swap(d.cover) ?? d.cover })),
            })))
            setMusicArtists((list) => list.map((a) => ({ ...a, photo: swap(a.photo), bannerImage: swap(a.bannerImage) })))
            setCollections((list) => list.map((g) => ({ ...g, cover: swap(g.cover) ?? g.cover })))
            setToast(plural(rewrites.length, 'Renamed {n} asset', 'Renamed {n} assets'))
          }}>{t('Rename now')}</button>
        </div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Clean orphan assets')}</h4>
            <p>{t('Deletes files no item, group cover, or artist photo references anymore. Reclaims disk from fetched-and-discarded covers.')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={() => askConfirm(
            t('Scan the assets/ folder and delete every file no item references anymore? Reclaims disk used by covers you fetched from an API and then discarded before saving.'),
            async () => {
              const r = await window.ipcRenderer.invoke('storage:clean-orphan-assets')
              if (!r?.ok) { setToast(t('Scan failed: {error}', { error: r?.error ?? 'unknown' })); return }
              if (r.removed > 0) setToast(plural(r.removed, 'Removed {n} orphan · freed {bytes} MB ({referenced} references / {scanned} files scanned)', 'Removed {n} orphans · freed {bytes} MB ({referenced} references / {scanned} files scanned)', { bytes: (r.bytes / 1024 / 1024).toFixed(2), referenced: r.referenced, scanned: r.scanned }))
              else setToast(t('Nothing to clean · {referenced} references / {scanned} files on disk', { referenced: r.referenced, scanned: r.scanned }))
            },
          )}>{t('Scan & delete')}</button>
        </div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Clean migration leftovers')}</h4>
            <p>{t('Deletes one-shot safety nets from upgrades / restores (')}<code>data.pre-split.json</code>, <code>data.pre-restore/</code>{t('). Rotating snapshots stay put.')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={async () => {
            const r = await window.ipcRenderer.invoke('storage:cleanup-migration-artifacts')
            if (r?.removed > 0) setToast(t('Freed {bytes} KB', { bytes: (r.bytes / 1024).toFixed(1) }))
            else setToast(t('Nothing to clean'))
          }}>{t('Delete backups')}</button>
        </div>
      </div>

      <div className="maintenance-group">
        <div className="maintenance-group-title">{t('Reference')}</div>
        <div className="maintenance-row">
          <div className="maintenance-row-info">
            <h4>{t('Image upload guide')}</h4>
            <p>{t('Recommended aspect + dimensions for every image slot in the app. Every slot accepts PNG · JPG · WebP · GIF · AVIF · BMP · SVG.')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={() => openTool('imageGuide')}>{t('Show guide')}</button>
        </div>
      </div>

      <div className="settings-section-title">{t('Danger zone')}</div>
      <div className="field-group">
        <label>{t('Reset settings')}</label>
        <button type="button" className="secondary-btn" onClick={() => askConfirm(t('Reset all settings to defaults? Your library data won’t be affected.'), () => { setSettings(DEFAULT_SETTINGS); setLayout(DEFAULT_SETTINGS.defaultLayout); setToast('Settings reset') })}>{t('Reset to defaults')}</button>
      </div>
      <div className="field-group">
        <label>{t('Delete all data')}</label>
        <button type="button" className="danger-btn" onClick={handleWipeAll}>{t('Delete all data')}</button>
      </div>
      <div className="field-group">
        <label>{t('About')}</label>
        <div className="about-box">
          <p className="about-title">{t('Omnio')}{' '}<span className="about-version">{t('v{APP_VERSION}', { APP_VERSION: APP_VERSION })}</span></p>
          <p className="about-tagline">{t('A personal hobby backlog tracker for games, music, movies, series, anime, donghua, manga family, books and visual novels.')}</p>
          <p className="about-line">{t('Local-only. No accounts, no telemetry, no cloud. Your data lives on this machine.')}</p>
          <p className="about-section-title">{t('New in this release')}</p>
          <ReleaseNotes version={APP_VERSION} onOpenLink={(url) => { void invoke('updates:open-url', url) }} />
          <p className="about-line">
            <a
              href="https://github.com/TonyMontania/Omnio/releases"
              className="about-releases-link"
              onClick={(e) => { e.preventDefault(); invoke('updates:open-url', 'https://github.com/TonyMontania/Omnio/releases') }}
            >{t('Show all release notes →')}</a>
          </p>
          <p className="about-line about-stack">{t('Built with Tauri · Rust · React · Vite · TypeScript')}</p>
          <p className="about-line" style={{ marginTop: 8 }}>
            {t('Arcade → Grid mode adapted from')}{' '}
            <a
              href="https://github.com/doopu/1ccTracker"
              className="about-releases-link"
              onClick={(e) => { e.preventDefault(); invoke('updates:open-url', 'https://github.com/doopu/1ccTracker') }}
            >{t('doopu/1ccTracker')}</a>
            .
          </p>
        </div>
      </div>
    </>
  )
}
