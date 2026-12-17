import { useEffect, useMemo, useRef, type Dispatch, type SetStateAction } from 'react'
import { t } from '../i18n'
import { formatMinutes, parsePlayTime } from '../insights/stats'
import type { AnyItem } from '../types'
import { isTauriHost } from '../utils/ipc-shim'

export function toPlayTime(totalMinutes: number): string {
  return `${Math.floor(totalMinutes / 60)}.${String(totalMinutes % 60).padStart(2, '0')}`
}

export function usePlaytimeWatcher(items: AnyItem[], setItems: Dispatch<SetStateAction<AnyItem[]>>, setToast: (message: string) => void) {
  const available = isTauriHost() && !/Android/i.test(navigator.userAgent)
  const leftover = useRef(new Map<string, number>())
  const sessionSeconds = useRef(new Map<string, number>())
  const titles = useRef(new Map<string, string>())

  const watched = useMemo(
    () => items.filter((i) => i.categoryId === 'videojuegos' && i.exePath).map((i) => ({ id: i.id, exe: i.exePath! })),
    [items],
  )
  const key = watched.map((w) => `${w.id}=${w.exe}`).join('|')
  titles.current = new Map(items.map((i) => [i.id, i.title]))

  useEffect(() => {
    if (!available) return
    void window.ipcRenderer.invoke('playtime:watch', watched)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [available, key])

  useEffect(() => {
    if (!available) return
    const onSession = (_: unknown, p: { id: string; seconds: number }) => {
      const seconds = (leftover.current.get(p.id) ?? 0) + p.seconds
      const minutes = Math.floor(seconds / 60)
      leftover.current.set(p.id, seconds % 60)
      sessionSeconds.current.set(p.id, (sessionSeconds.current.get(p.id) ?? 0) + p.seconds)
      if (minutes === 0) return
      setItems((prev) => prev.map((i) => (i.id === p.id ? { ...i, playTime: toPlayTime(parsePlayTime(i.playTime) + minutes) } as AnyItem : i)))
    }
    const onRunning = (_: unknown, p: { id: string; running: boolean }) => {
      const title = titles.current.get(p.id) ?? ''
      if (p.running) {
        sessionSeconds.current.set(p.id, 0)
        setToast(t('Counting play time: {title}', { title }))
      } else {
        const played = Math.round((sessionSeconds.current.get(p.id) ?? 0) / 60)
        if (played > 0) setToast(t('{title}: {time} played this session', { title, time: formatMinutes(played) }))
      }
    }
    window.ipcRenderer.on('playtime:session', onSession)
    window.ipcRenderer.on('playtime:running', onRunning)
    return () => {
      window.ipcRenderer.off('playtime:session', onSession)
      window.ipcRenderer.off('playtime:running', onRunning)
    }
  }, [available, setItems, setToast])
}
