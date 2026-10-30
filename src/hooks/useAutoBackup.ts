import { useEffect, type Dispatch, type SetStateAction } from 'react'
import type { Settings } from '../app/settings'
import { t } from '../i18n'

/**
 * Scheduled auto-backup: checks hourly (first 20 s after start) and copies
 * the library to the chosen folder once the daily or weekly cadence has
 * passed. Silent on success, shows a toast on failure.
 */
export function useAutoBackup(settings: Settings, setSettings: Dispatch<SetStateAction<Settings>>, setToast: (message: string) => void) {
  useEffect(() => {
    const interval = settings.autoBackupInterval ?? 'off'
    const target = settings.autoBackupTarget
    if (interval === 'off' || !target) return
    const gapMs = interval === 'weekly' ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000
    const check = async () => {
      const last = settings.autoBackupLastAt ?? 0
      if (Date.now() - last < gapMs) return
      const r = await window.ipcRenderer.invoke('storage:copy-data-to', target) as { ok: boolean; error?: string; files?: number; path?: string }
      if (r?.ok) setSettings((s) => ({ ...s, autoBackupLastAt: Date.now() }))
      else setToast(t('Auto-backup failed: {error}', { error: r?.error ?? 'unknown' }))
    }
    const first = setTimeout(check, 20_000)
    const hourly = setInterval(check, 60 * 60 * 1000)
    return () => { clearTimeout(first); clearInterval(hourly) }
    // setSettings / setToast are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.autoBackupInterval, settings.autoBackupTarget, settings.autoBackupLastAt])
}
