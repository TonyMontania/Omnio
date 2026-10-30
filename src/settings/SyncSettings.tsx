import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { t } from '../i18n'
import { SyncIcon } from '../icons'
import type { SyncServerInfo } from '../hooks/useSyncServer'
import { isTauriHost } from '../utils/ipc-shim'
import { checkPc, isPhoneApp, newSyncCode, SyncError, syncWithPc, type SyncSummary } from '../sync/syncWithPc'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  setToast: (message: string) => void
  serverInfo: SyncServerInfo | null
  /** Reloads the library from disk after a sync wrote it. */
  reloadLibrary: () => Promise<void>
}

// Settings → Sync. On a PC it turns on the local-network server the phone
// syncs with; on the phone it finds the PC and runs the sync. Using the
// phone on its own needs none of this.
export default function SyncSettings(props: Props) {
  if (!isTauriHost()) {
    return <p className="hint">{t('Sync between your PC and your phone works in the Omnio app.')}</p>
  }
  return isPhoneApp() ? <PhoneSync {...props} /> : <PcSync {...props} />
}

function PcSync({ settings, setSettings, serverInfo }: Props) {
  const server = settings.syncServer
  const enable = (on: boolean) => setSettings((s) => ({
    ...s,
    syncServer: { enabled: on, code: s.syncServer?.code || newSyncCode() },
  }))
  return (
    <>
      <div className="settings-section-title">{t('Sync with your phone')}</div>
      <div className="field-group">
        <label>{t('Let your phone sync with this PC')}</label>
        <div className="yesno">
          <button type="button" className={server?.enabled ? 'pill active' : 'pill'} onClick={() => enable(true)}>{t('Yes')}</button>
          <button type="button" className={!server?.enabled ? 'pill active' : 'pill'} onClick={() => enable(false)}>{t('No')}</button>
        </div>
        <p className="hint">{t('While Omnio is open on this PC, the Omnio app on your phone can bring over your library and keep both in step. Everything travels over your own Wi-Fi; nothing goes through the internet.')}</p>
      </div>
      {server?.enabled && (
        <div className="field-group">
          {serverInfo?.error ? (
            <p className="hint">{t('Sync could not start: {error}', { error: serverInfo.error })}</p>
          ) : (
            <>
              <div className="sync-pair">
                <div>
                  <span className="sync-pair-label">{t('Code')}</span>
                  <span className="sync-pair-value">{server.code.slice(0, 3)} {server.code.slice(3)}</span>
                </div>
                <div>
                  <span className="sync-pair-label">{t('Address')}</span>
                  <span className="sync-pair-value small">{serverInfo?.addresses[0] ?? '…'}</span>
                </div>
              </div>
              <div className="settings-actions">
                <button type="button" className="secondary-btn compact" onClick={() => setSettings((s) => ({ ...s, syncServer: { enabled: true, code: newSyncCode() } }))}>{t('New code')}</button>
              </div>
              <p className="hint">{t('On your phone, open Settings → Sync and tap Find my PC, then enter this code. Both devices need to be on the same Wi-Fi. The first time, Windows may ask whether Omnio can use private networks: allow it. A new code disconnects the phones that used the old one.')}</p>
            </>
          )}
        </div>
      )}
    </>
  )
}

function summaryText(s: SyncSummary): string {
  const parts = [
    t('{n} added', { n: s.added }),
    t('{n} updated', { n: s.updated }),
    t('{n} removed', { n: s.removed }),
    t('{n} images copied', { n: s.imagesDownloaded + s.imagesUploaded }),
  ]
  return t('Synced: {summary}', { summary: parts.join(' · ') })
}

function errorText(e: unknown): string {
  if (e instanceof SyncError && e.kind === 'wrong-code') return t('The code doesn\'t match. Check the one your PC shows in Settings → Sync.')
  if (e instanceof SyncError && e.kind === 'unreachable') return t('Couldn\'t reach your PC. Check that Omnio is open on it with sync turned on, and that both are on the same Wi-Fi.')
  return t('Sync failed: {error}', { error: e instanceof Error ? e.message : String(e) })
}

function PhoneSync({ settings, setSettings, setToast, reloadLibrary }: Props) {
  const remote = settings.syncRemote
  const [editing, setEditing] = useState(!remote)
  const [address, setAddress] = useState(remote?.address ?? '')
  const [code, setCode] = useState(remote?.code ?? '')
  const [found, setFound] = useState<{ address: string; name: string }[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onProgress = (_: unknown, p: { done: number; total: number }) => setProgress(p)
    window.ipcRenderer.on('sync:progress', onProgress)
    return () => window.ipcRenderer.off('sync:progress', onProgress)
  }, [])

  const search = async () => {
    setSearching(true)
    setError(null)
    const list = await window.ipcRenderer.invoke('sync:discover') as { address: string; name: string }[]
    setFound(list ?? [])
    if (list?.length === 1) setAddress(list[0].address)
    setSearching(false)
  }

  const run = async (target: { address: string; code: string }, name?: string) => {
    setBusy(true)
    setError(null)
    setProgress(null)
    try {
      const pcName = name ?? await checkPc(target)
      const summary = await syncWithPc(target)
      await reloadLibrary()
      setSettings((s) => ({ ...s, syncRemote: { ...target, name: pcName || s.syncRemote?.name, lastSyncAt: Date.now() } }))
      setEditing(false)
      setToast(summaryText(summary))
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  const status = busy && (progress && progress.total > 0
    ? t('Copying images… {done} / {total}', { done: progress.done, total: progress.total })
    : t('Syncing…'))

  return (
    <>
      <div className="settings-section-title">{t('Sync with your PC')}</div>
      {!editing && remote ? (
        <div className="field-group">
          <label>{remote.name || remote.address}</label>
          <p className="hint">
            {remote.lastSyncAt
              ? t('Last synced {when}', { when: new Date(remote.lastSyncAt).toLocaleString() })
              : t('Not synced yet')}
          </p>
          <div className="settings-actions">
            <button type="button" className="primary-btn" disabled={busy} onClick={() => run(remote, remote.name)}><SyncIcon size={14} />{t('Sync now')}</button>
            <button type="button" className="secondary-btn" disabled={busy} onClick={() => setEditing(true)}>{t('Change PC')}</button>
          </div>
          {status && <p className="hint">{status}</p>}
          {error && <p className="hint sync-error">{error}</p>}
          <p className="hint">{t('Brings over what changed on your PC and sends what changed here. Each item keeps its latest edit; settings stay separate on each device. Omnio has to be open on the PC with sync turned on.')}</p>
        </div>
      ) : (
        <div className="field-group">
          <p className="hint">{t('You can use Omnio on this phone on its own. To bring over the library from your PC, turn on Settings → Sync there, then connect here.')}</p>
          <div className="settings-actions">
            <button type="button" className="secondary-btn" disabled={searching || busy} onClick={search}>{searching ? t('Searching…') : t('Find my PC')}</button>
          </div>
          {found && found.length === 0 && <p className="hint">{t('No PC found. Check that sync is on in Omnio on your PC and that both are on the same Wi-Fi, or type its address.')}</p>}
          {found && found.length > 1 && (
            <div className="settings-actions">
              {found.map((f) => (
                <button key={f.address} type="button" className={address === f.address ? 'pill active' : 'pill'} onClick={() => setAddress(f.address)}>{f.name}</button>
              ))}
            </div>
          )}
          <label htmlFor="sync-address">{t('PC address')}</label>
          <input id="sync-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="192.168.1.5:47823" inputMode="url" autoCapitalize="off" autoCorrect="off" />
          <label htmlFor="sync-code">{t('Code')}</label>
          <input id="sync-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" inputMode="numeric" />
          <div className="settings-actions">
            <button type="button" className="primary-btn" disabled={busy || !address.trim() || code.length !== 6} onClick={() => run({ address: address.trim(), code }, found?.find((f) => f.address === address)?.name)}>{t('Connect and sync')}</button>
            {remote && <button type="button" className="secondary-btn" disabled={busy} onClick={() => setEditing(false)}>{t('Cancel')}</button>}
          </div>
          {status && <p className="hint">{status}</p>}
          {error && <p className="hint sync-error">{error}</p>}
        </div>
      )}
      {remote && (
        <div className="field-group">
          <label>{t('Stop syncing')}</label>
          <div className="settings-actions">
            <button type="button" className="secondary-btn compact" disabled={busy} onClick={() => {
              setSettings((s) => ({ ...s, syncRemote: undefined }))
              setEditing(true)
            }}>{t('Forget this PC')}</button>
          </div>
          <p className="hint">{t('Your library stays on this phone; it just stops syncing.')}</p>
        </div>
      )}
    </>
  )
}
