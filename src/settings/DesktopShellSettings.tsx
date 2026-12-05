// Settings > Behavior, desktop app only: starting with Windows, the tray
// icon and the system-wide shortcut that opens Quick add from any other app.

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { acceleratorFromKey, showAccelerator } from '../app/desktop'
import type { Settings } from '../app/settings'
import { t } from '../i18n'
import { SettingsRow, YesNo } from './SettingsLayout'
import StartWithWindowsSettings from './StartWithWindowsSettings'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

export default function DesktopShellSettings({ settings, setSettings }: Props) {
  const [recording, setRecording] = useState(false)
  const [needsModifier, setNeedsModifier] = useState(false)
  const shortcut = settings.quickAddShortcut ?? ''

  useEffect(() => {
    if (!recording) return
    const capture = (e: KeyboardEvent) => {
      // Ahead of the app's own shortcuts, so the keys only get recorded.
      e.preventDefault()
      e.stopPropagation()
      if (e.key === 'Escape') { setRecording(false); setNeedsModifier(false); return }
      const acc = acceleratorFromKey(e)
      if (acc === null) return
      if (acc === 'needs-modifier') { setNeedsModifier(true); return }
      setNeedsModifier(false)
      setRecording(false)
      setSettings((s) => ({ ...s, quickAddShortcut: acc }))
    }
    window.addEventListener('keydown', capture, true)
    return () => window.removeEventListener('keydown', capture, true)
  }, [recording, setSettings])

  return (
    <>
      {/Windows/i.test(navigator.userAgent) && <StartWithWindowsSettings trayIcon={!!settings.trayIcon} />}
      <SettingsRow
        label={t('Keep Omnio in the system tray')}
        hint={t('Shows an Omnio icon next to the clock. Closing the window then leaves Omnio running there, so new-episode notices and play time keep working. Click the icon to bring the window back, or right-click it to quit.')}
        control={<YesNo value={!!settings.trayIcon} onChange={(v) => setSettings((s) => ({ ...s, trayIcon: v }))} />}
      />
      <SettingsRow
        label={t('Shortcut for Quick add from anywhere')}
        hint={<>
          {t('Works even when Omnio is in the background or in the tray: it brings the window up with Quick add open. Try something like Ctrl+Alt+A.')}
          {needsModifier && <><br /><span className="desktop-shortcut-warn">{t('Include Ctrl, Alt or Win, so the keys still work as usual in other apps.')}</span></>}
        </>}
        control={<>
          {recording
            ? <span className="shortcut-recording">{t('Press the keys…')}</span>
            : shortcut
              ? <kbd className="shortcut-kbd">{showAccelerator(shortcut)}</kbd>
              : <span className="shortcut-disabled">{t('None')}</span>}
          <button type="button" className="secondary-btn" onClick={() => { setNeedsModifier(false); setRecording((r) => !r) }}>
            {recording ? t('Cancel') : shortcut ? t('Change') : t('Record shortcut')}
          </button>
          {shortcut && !recording && (
            <button type="button" className="ghost-btn" onClick={() => setSettings((s) => ({ ...s, quickAddShortcut: '' }))}>{t('Remove')}</button>
          )}
        </>}
      />
    </>
  )
}
