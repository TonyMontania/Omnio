import { useEffect, useRef } from 'react'
import type { Settings } from '../app/settings'
import { hasDesktopShell, QUICK_ADD_EVENT } from '../app/desktop'
import { t } from '../i18n'

/**
 * Keeps the tray icon, the system-wide Quick add shortcut and the interface
 * size in step with Settings (handlers/desktop.rs), and opens Quick add when
 * either one asks for it.
 */
export function useDesktopShell(loaded: boolean, settings: Settings, openQuickAdd: () => void, setToast: (msg: string) => void) {
  const available = hasDesktopShell()
  const openRef = useRef(openQuickAdd)
  openRef.current = openQuickAdd
  const toastRef = useRef(setToast)
  toastRef.current = setToast

  useEffect(() => {
    if (!available) return
    const listener = () => openRef.current()
    window.ipcRenderer.on(QUICK_ADD_EVENT, listener)
    return () => { window.ipcRenderer.off(QUICK_ADD_EVENT, listener) }
  }, [available])

  const tray = !!settings.trayIcon
  useEffect(() => {
    if (!available || !loaded) return
    void window.ipcRenderer.invoke('desktop:set-tray', tray, { open: t('Open Omnio'), quickAdd: t('Quick add…'), quit: t('Quit Omnio') })
      .then((r) => { if (!r.ok) toastRef.current(t('The tray icon could not be shown: {error}', { error: r.error })) })
  }, [available, loaded, tray, settings.language])

  const shortcut = settings.quickAddShortcut ?? ''
  useEffect(() => {
    if (!available || !loaded) return
    void window.ipcRenderer.invoke('desktop:set-quick-add-shortcut', shortcut)
      .then((r) => { if (!r.ok) toastRef.current(t('The shortcut {keys} could not be set. Another app may be using it.', { keys: shortcut })) })
  }, [available, loaded, shortcut])

  const zoom = settings.uiScale ?? 1
  useEffect(() => {
    if (!available || !loaded) return
    void window.ipcRenderer.invoke('desktop:set-zoom', zoom)
  }, [available, loaded, zoom])
}
