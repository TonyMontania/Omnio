import type { Dispatch, MutableRefObject, ReactNode, SetStateAction } from 'react'
import type { BrokenAsset } from '../app/brokenAssets'
import { type Layout } from '../app/library'
import { DEFAULT_SETTINGS, type Settings } from '../app/settings'
import { type ToolId } from '../app/tools'
import { APP_VERSION } from '../app/updates'
import ReleaseNotes from '../components/ReleaseNotes'
import { assetSwap, renameArtistAssets, renameCollectionAssets, renameItemAssets } from '../data/loadLibrary'
import { plural, t } from '../i18n'
import { type AnyItem, type Collection, type MusicArtist } from '../types'
import { invoke } from '../utils/ipc'
import { SettingsGroup, SettingsRow } from './SettingsLayout'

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

const openUrl = (url: string) => { void invoke('updates:open-url', url) }

/** A maintenance task: what it does on the left, the button that runs it on the right. */
function Task({ label, hint, action, onClick, danger }: { label: string; hint: ReactNode; action: string; onClick: () => void; danger?: boolean }) {
  return <SettingsRow label={label} hint={hint} control={<button type="button" className={danger ? 'danger-btn' : 'secondary-btn'} onClick={onClick}>{action}</button>} />
}

export default function MaintenanceSettings({ setSettings, setItems, setCollections, setMusicArtists, setLayout, skipHistoryRef, setBrokenAssets, setToast, askConfirm, handleWipeAll, openTool }: Props) {
  return (
    <>
      <SettingsGroup title={t('Cleanup & organization')}>
        <Task label={t('Find duplicates')} hint={t('Fuzzy-matches titles across every library and lets you merge or delete duplicates.')} action={t('Find similar titles')} onClick={() => openTool('dup')} />
        <Task
          label={t('Genre normalizer')}
          hint={<>{t('Merge variants that spell the same concept differently ("Sci-Fi" / "Science Fiction" / "Ciencia ficción"). Applies only to')}{' '}<code>genres[]</code>; <code>tags[]</code>{' '}{t('stay as they are.')}</>}
          action={t('Merge genres')}
          onClick={() => openTool('genreNormalizer')}
        />
        <Task label={t('Role normalizer')} hint={t('Same idea for band-member roles across every Music Artist — keeps the band-timeline color palette consistent.')} action={t('Merge roles')} onClick={() => openTool('roleNormalizer')} />
        <Task
          label={t('Tag hierarchy')}
          hint={<>{t('Nest tags under a parent (e.g.')}{' '}<code>jrpg → turn-based</code>{t('). Selecting the parent in Filters matches every descendant; item cards still show the leaf tag.')}</>}
          action={t('Edit hierarchy')}
          onClick={() => openTool('tagHierarchy')}
        />
      </SettingsGroup>

      <SettingsGroup title={t('Data integrity')}>
        <Task label={t('Audit incomplete items')} hint={t('Diagnostic scan — reports which core fields are missing per library (cover, rating, status, authors / developers, release year…). Non-destructive.')} action={t('Scan items')} onClick={() => openTool('audit')} />
        <Task
          label={t('Find broken covers')}
          hint={<>{t('Lists every')}{' '}<code>cover</code> / <code>banner</code> / <code>logo</code> / <code>volume</code> / <code>photo</code>{' '}{t('whose file is missing on disk. Pick and clear the reference to re-fetch cleanly.')}</>}
          action={t('Scan files')}
          onClick={async () => {
            const r = await window.ipcRenderer.invoke('storage:audit-broken-assets') as { ok: boolean; broken?: BrokenAsset[]; error?: string }
            if (!r?.ok) { setToast(t('Audit failed: {error}', { error: r?.error ?? 'unknown' })); return }
            setBrokenAssets(r.broken ?? [])
            openTool('brokenAssets')
          }}
        />
      </SettingsGroup>

      <SettingsGroup title={t('Asset maintenance')}>
        <Task
          label={t('Organize files')}
          hint={<>{t('Puts every image and file in')}{' '}<code>{t('assets/[library]/[title]/[type]/')}</code>{' '}{t('with folder names in the interface language, and names each file after its title. Saving already does this; use it to tidy everything at once.')}</>}
          action={t('Organize now')}
          onClick={async () => {
            const r = await window.ipcRenderer.invoke('storage:rename-all-assets') as { ok: boolean; renamed?: number; rewrites?: { from: string; to: string }[]; error?: string }
            if (!r?.ok) { setToast(t('Rename failed: {error}', { error: r?.error ?? 'unknown' })); return }
            const rewrites = r.rewrites ?? []
            if (rewrites.length === 0) { setToast(t('Every file is already in its folder')); return }
            const swap = assetSwap(rewrites)
            skipHistoryRef.current = true
            setItems((list) => list.map((it) => renameItemAssets(it, swap)))
            setMusicArtists((list) => list.map((a) => renameArtistAssets(a, swap)))
            setCollections((list) => list.map((g) => renameCollectionAssets(g, swap)))
            setToast(plural(rewrites.length, 'Moved {n} file', 'Moved {n} files'))
          }}
        />
        <Task
          label={t('Clean orphan assets')}
          hint={t('Deletes files no item, group cover, or artist photo references anymore. Reclaims disk from fetched-and-discarded covers.')}
          action={t('Scan & delete')}
          onClick={() => askConfirm(
            t('Scan the assets/ folder and delete every file no item references anymore? Reclaims disk used by covers you fetched from an API and then discarded before saving.'),
            async () => {
              const r = await window.ipcRenderer.invoke('storage:clean-orphan-assets')
              if (!r?.ok) { setToast(t('Scan failed: {error}', { error: r?.error ?? 'unknown' })); return }
              if (r.removed > 0) setToast(plural(r.removed, 'Removed {n} orphan · freed {bytes} MB ({referenced} references / {scanned} files scanned)', 'Removed {n} orphans · freed {bytes} MB ({referenced} references / {scanned} files scanned)', { bytes: (r.bytes / 1024 / 1024).toFixed(2), referenced: r.referenced, scanned: r.scanned }))
              else setToast(t('Nothing to clean · {referenced} references / {scanned} files on disk', { referenced: r.referenced, scanned: r.scanned }))
            },
          )}
        />
        <Task
          label={t('Clean migration leftovers')}
          hint={<>{t('Deletes one-shot safety nets from upgrades / restores (')}<code>data.pre-split.json</code>, <code>data.pre-restore/</code>{t('). Rotating snapshots stay put.')}</>}
          action={t('Delete backups')}
          onClick={async () => {
            const r = await window.ipcRenderer.invoke('storage:cleanup-migration-artifacts')
            if (r?.removed > 0) setToast(t('Freed {bytes} KB', { bytes: (r.bytes / 1024).toFixed(1) }))
            else setToast(t('Nothing to clean'))
          }}
        />
        <Task label={t('Image upload guide')} hint={t('Recommended aspect + dimensions for every image slot in the app. Every slot accepts PNG · JPG · WebP · GIF · AVIF · BMP · SVG.')} action={t('Show guide')} onClick={() => openTool('imageGuide')} />
      </SettingsGroup>

      <SettingsGroup title={t('Help')}>
        <Task label={t('Getting started guide')} hint={t('The first steps card at the top of Home. It ticks steps off as you do them.')} action={t('Show on Home')} onClick={() => { setSettings((s) => ({ ...s, gettingStarted: 'shown' })); setToast(t('The guide is back on Home')) }} />
      </SettingsGroup>

      <SettingsGroup title={t('Danger zone')}>
        <Task
          label={t('Reset settings')}
          hint={t('Theme, layout, keys and every other preference go back to how they were on first launch. Your library stays as it is.')}
          action={t('Reset to defaults')}
          onClick={() => askConfirm(t('Reset all settings to defaults? Your library data won’t be affected.'), () => { setSettings(DEFAULT_SETTINGS); setLayout(DEFAULT_SETTINGS.defaultLayout); setToast(t('Settings reset')) })}
        />
        <Task label={t('Delete all data')} hint={t('Removes every title, image and setting from this install. Export a backup first if you might want them back.')} action={t('Delete all data')} onClick={handleWipeAll} danger />
      </SettingsGroup>

      <SettingsGroup title={t('About')}>
        <div className="about-box">
          <p className="about-title">Omnio{' '}<span className="about-version">v{APP_VERSION}</span></p>
          <p className="about-tagline">{t('A personal hobby backlog tracker for games, music, movies, series, anime, donghua, manga family, light novels, books, visual novels, board games, figures, trading cards, arcade and gacha.')}</p>
          <p className="about-line">{t('Local-only. No accounts, no telemetry, no cloud. Your data lives on this machine.')}</p>
          <p className="about-section-title">{t('New in this release')}</p>
          <ReleaseNotes version={APP_VERSION} onOpenLink={openUrl} />
          <p className="about-line">
            <a href="https://github.com/TonyMontania/Omnio/releases" className="about-releases-link" onClick={(e) => { e.preventDefault(); openUrl('https://github.com/TonyMontania/Omnio/releases') }}>{t('Show all release notes →')}</a>
          </p>
          <p className="about-line about-stack">{t('Built with Tauri · Rust · React · Vite · TypeScript')}</p>
          <p className="about-line" style={{ marginTop: 8 }}>
            {t('Arcade → Grid mode adapted from')}{' '}
            <a href="https://github.com/doopu/1ccTracker" className="about-releases-link" onClick={(e) => { e.preventDefault(); openUrl('https://github.com/doopu/1ccTracker') }}>doopu/1ccTracker</a>
            .
          </p>
        </div>
      </SettingsGroup>
    </>
  )
}
