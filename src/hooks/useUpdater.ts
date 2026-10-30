import { useEffect, useState } from 'react'
import { APP_VERSION, AUTO_UPDATE_KINDS, type DownloadState, type UpdateInfo } from '../app/updates'
import { t } from '../i18n'
import { invoke } from '../utils/ipc'

// In-app updates: checks GitHub Releases shortly after start, finds the
// asset that matches how this copy was installed, downloads it with
// progress and hands it to `updates:apply`.
export function useUpdater() {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null)
  const [updateCheckState, setUpdateCheckState] = useState<'idle' | 'checking' | 'up-to-date' | 'error'>('idle')
  const [updateCheckError, setUpdateCheckError] = useState<string | null>(null)
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false)
  const [updateInstallKind, setUpdateInstallKind] = useState<string>('unknown')
  const [downloadState, setDownloadState] = useState<DownloadState>({ phase: 'idle' })
  const [updateModalOpen, setUpdateModalOpen] = useState(false)

  const runUpdateCheck = async (silent: boolean) => {
    if (!silent) setUpdateCheckState('checking')
    setUpdateCheckError(null)
    const r = await invoke('updates:check', APP_VERSION)
    if (!r.ok) {
      if (!silent) { setUpdateCheckState('error'); setUpdateCheckError(r.error) }
      return
    }
    if (r.hasUpdate) {
      const installKind = await invoke('updates:install-kind')
      let matchedAssetUrl: string | undefined
      let matchedAssetName: string | undefined
      let matchedAssetSha256: string | undefined
      if (installKind.assetHint && Array.isArray(r.assets)) {
        const hit = r.assets.find((a) => a.name.toLowerCase().endsWith(installKind.assetHint.toLowerCase()))
        if (hit) { matchedAssetUrl = hit.url; matchedAssetName = hit.name; matchedAssetSha256 = hit.sha256 }
      }
      setUpdateInstallKind(installKind.kind)
      setUpdateInfo({ current: r.current, latest: r.latest, htmlUrl: r.htmlUrl, publishedAt: r.publishedAt, notes: r.notes, matchedAssetUrl, matchedAssetName, matchedAssetSha256 })
      setUpdateBannerDismissed(false)
      if (!silent) setUpdateCheckState('idle')
    } else {
      setUpdateInfo(null)
      if (!silent) setUpdateCheckState('up-to-date')
    }
  }

  useEffect(() => {
    const t = setTimeout(() => { runUpdateCheck(true) }, 1500)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const handler = (_ev: unknown, p: { received: number; total: number }) => {
      setDownloadState((s) => s.phase === 'downloading' ? { phase: 'downloading', received: p.received, total: p.total } : s)
    }
    window.ipcRenderer.on('updates:progress', handler)
    return () => { window.ipcRenderer.off('updates:progress', handler) }
  }, [])

  const startAssistedDownload = async () => {
    if (!updateInfo?.matchedAssetUrl || !updateInfo.matchedAssetName) return
    setUpdateModalOpen(true)
    setDownloadState({ phase: 'downloading', received: 0, total: 0 })
    const r = await invoke('updates:download', updateInfo.matchedAssetUrl, updateInfo.matchedAssetName, updateInfo.matchedAssetSha256 ?? null)
    if (!r.ok) {
      setDownloadState({ phase: 'error', message: r.error === 'checksum-mismatch' ? t('The downloaded file doesn\'t match the published one, so it was deleted. Try again in a moment.') : r.error })
      return
    }
    setDownloadState({ phase: 'done', path: r.path, size: r.size, verified: r.verified })
  }

  // Installs the verified download the way this build was installed;
  // Omnio closes and the new version opens on its own.
  const finalizeUpdate = async () => {
    if (downloadState.phase !== 'done') return
    const { path } = downloadState
    if (!downloadState.verified || !AUTO_UPDATE_KINDS.has(updateInstallKind)) {
      await invoke('updates:reveal', path)
      setUpdateModalOpen(false)
      return
    }
    // Android installs through the system installer, which the app reaches
    // through the bridge MainActivity adds (ApkInstaller.kt).
    if (updateInstallKind === 'android-apk') {
      const status = (window as Window & { OmnioAndroid?: { installApk(path: string): string } }).OmnioAndroid?.installApk(path)
      if (status === 'started') setDownloadState({ phase: 'installing', path })
      else if (status === 'needs-permission') setDownloadState({ ...downloadState, notice: t('Allow Omnio to install apps in the screen that just opened, then come back and tap Install again.') })
      else setDownloadState({ phase: 'error', message: t('Android didn\'t accept the downloaded file.'), path })
      return
    }
    setDownloadState({ phase: 'installing', path })
    const r = await invoke('updates:apply', path, updateInstallKind)
    if (!r.ok) setDownloadState({ phase: 'error', message: r.error, path })
  }

  return {
    updateInfo, updateCheckState, updateCheckError, updateBannerDismissed, setUpdateBannerDismissed,
    updateInstallKind, downloadState, updateModalOpen, setUpdateModalOpen,
    runUpdateCheck, startAssistedDownload, finalizeUpdate,
  }
}
