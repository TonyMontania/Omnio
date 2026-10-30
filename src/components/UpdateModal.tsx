import { AUTO_UPDATE_KINDS, type DownloadState, type UpdateInfo } from '../app/updates'
import { t } from '../i18n'
import { invoke } from '../utils/ipc'

interface Props {
  updateInfo: UpdateInfo
  downloadState: DownloadState
  updateInstallKind: string
  setUpdateModalOpen: (open: boolean) => void
  startAssistedDownload: () => Promise<void>
  finalizeUpdate: () => Promise<void>
}

// Download and install dialog for a newer release.
export default function UpdateModal({ updateInfo, downloadState, updateInstallKind, setUpdateModalOpen, startAssistedDownload, finalizeUpdate }: Props) {
  return (
    <div className="modal-overlay" onClick={() => downloadState.phase !== 'downloading' && downloadState.phase !== 'installing' && setUpdateModalOpen(false)}>
      <div className="modal-box" style={{ width: 440 }} onClick={(e) => e.stopPropagation()}>
        <p className="modal-brand">{t('Update to Omnio {latest}', { latest: updateInfo.latest })}</p>
        {downloadState.phase === 'downloading' && (() => {
          const pct = downloadState.total > 0 ? Math.floor((downloadState.received / downloadState.total) * 100) : 0
          const mb = (n: number) => (n / (1024 * 1024)).toFixed(1)
          return (
            <>
              <p className="modal-message">{t('Downloading {matchedAssetName}…', { matchedAssetName: updateInfo.matchedAssetName })}</p>
              <div className="update-progress"><div className="update-progress-bar" style={{ width: `${pct}%` }} /></div>
              <p className="hint" style={{ marginTop: 8 }}>
                {t('{received} MB{value} · {pct}%', { received: mb(downloadState.received), value: downloadState.total > 0 ? ` ${t('/ {total} MB', { total: mb(downloadState.total) })}` : '', pct: pct })}
              </p>
            </>
          )
        })()}
        {downloadState.phase === 'done' && (() => {
          const auto = downloadState.verified && AUTO_UPDATE_KINDS.has(updateInstallKind)
          return (
            <>
              <p className="modal-message">
                {auto && updateInstallKind === 'android-apk' ? t('Download complete and verified. Tap Install to update Omnio.') : auto ? t('Download complete and verified. Omnio will close, install the update and open again.') : downloadState.verified ? t('Download complete. This build can\'t update itself, so open the file from its folder to install it.') : t('Download complete, but it couldn\'t be verified, so Omnio won\'t install it on its own. You can open it from its folder.')}
              </p>
              {auto && updateInstallKind === 'win-msi' && <p className="hint">{t('Windows may ask for permission once.')}</p>}
              {auto && updateInstallKind === 'android-apk' && <p className="hint">{t('Android asks you to confirm the update. The first time, it also asks you to allow Omnio to install apps.')}</p>}
              {downloadState.notice && <p className="hint">{downloadState.notice}</p>}
              {auto && (updateInstallKind === 'linux-deb' || updateInstallKind === 'linux-rpm') && <p className="hint">{t('Linux will ask for your password to install the package.')}</p>}
              <div className="modal-actions">
                <button className="ghost" onClick={() => setUpdateModalOpen(false)}>{t('Later')}</button>
                <button className="primary" onClick={finalizeUpdate}>{auto && updateInstallKind === 'android-apk' ? t('Install') : auto ? t('Install and restart') : t('Show in folder')}</button>
              </div>
            </>
          )
        })()}
        {downloadState.phase === 'installing' && (
          <p className="modal-message">{updateInstallKind === 'android-apk' ? t('Follow the steps on screen to finish the update.') : t('Installing… Omnio will open again in a moment.')}</p>
        )}
        {downloadState.phase === 'error' && (() => {
          const failedPath = downloadState.path
          return (
            <>
              <p className="modal-message" style={{ color: 'var(--danger)' }}>
                {failedPath ? t('The update couldn\'t be installed: {message}', { message: downloadState.message }) : t('Download failed: {message}', { message: downloadState.message })}
              </p>
              <div className="modal-actions">
                <button className="ghost" onClick={() => setUpdateModalOpen(false)}>{t('Close')}</button>
                {failedPath
                  ? <button className="primary" onClick={() => { void invoke('updates:reveal', failedPath); setUpdateModalOpen(false) }}>{t('Show in folder')}</button>
                  : <button className="primary" onClick={startAssistedDownload}>{t('Retry')}</button>}
              </div>
            </>
          )
        })()}
      </div>
    </div>
  )
}
