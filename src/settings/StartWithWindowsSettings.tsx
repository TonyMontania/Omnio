// Settings > Behavior, Windows only: open Omnio when you sign in, in a
// window or minimized. Windows keeps the setting (handlers/desktop.rs),
// so turning it off in Task Manager shows up here too.

import { useEffect, useState } from 'react'
import { t } from '../i18n'

interface State { enabled: boolean; minimized: boolean; blocked: boolean }

export default function StartWithWindowsSettings({ trayIcon }: { trayIcon: boolean }) {
  const [state, setState] = useState<State | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    void window.ipcRenderer.invoke('desktop:autostart-get').then((r) => { if (r.available) setState(r) })
  }, [])

  if (!state) return null
  const on = state.enabled && !state.blocked

  const apply = async (enabled: boolean, minimized: boolean) => {
    const r = await window.ipcRenderer.invoke('desktop:autostart-set', enabled, minimized)
    if (!r.ok) { setError(r.error); return }
    setError('')
    setState({ enabled, minimized, blocked: false })
  }

  return (
    <div className="field-group">
      <label>{t('Start with Windows')}</label>
      <div className="yesno">
        <button type="button" className={on ? 'pill active' : 'pill'} onClick={() => void apply(true, state.minimized)}>{t('Yes')}</button>
        <button type="button" className={!on ? 'pill active' : 'pill'} onClick={() => void apply(false, state.minimized)}>{t('No')}</button>
      </div>
      {on && (
        <div>
          <label className="settings-check">
            <input type="checkbox" checked={state.minimized} onChange={(e) => void apply(true, e.target.checked)} />
            {trayIcon ? t('Start minimized, in the tray') : t('Start minimized, in the taskbar')}
          </label>
        </div>
      )}
      {state.enabled && state.blocked && <p className="hint">{t('It is turned off in Task Manager > Startup apps. Choosing Yes here turns it back on.')}</p>}
      {error && <p className="hint desktop-shortcut-warn">{t('Could not change it: {error}', { error })}</p>}
      <p className="hint">{t('Opens Omnio when you sign in to Windows, so episode notices and play time are counted from the start. If you move Omnio to another folder, it follows the next time you open it from there.')}</p>
    </div>
  )
}
