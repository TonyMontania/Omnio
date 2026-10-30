import { useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from 'react'
import type { AnyItem } from '../types'
import type { Settings } from '../app/settings'
import { newEpisodes, noticeMessages } from '../utils/episodeNotices'
import { syncAiring, syncSeriesAiring, type AiringApi, type SeriesApi, type TmdbShow } from '../utils/airingSync'
import type { AniListMedia } from '../utils/anilist'

interface Options {
  loaded: boolean
  items: AnyItem[]
  settings: Settings
  setItems: Dispatch<SetStateAction<AnyItem[]>>
  skipHistoryRef: MutableRefObject<boolean>
}

/**
 * Every 15 minutes while Omnio is open: refreshes the next episode of
 * airing anime (AniList) and series (TMDb, when a key is set), and sends
 * desktop notifications for new episodes if they're turned on. These
 * updates don't become undo steps.
 */
export function useAiringSync({ loaded, items, settings, setItems, skipHistoryRef }: Options) {
  const itemsRef = useRef(items)
  itemsRef.current = items
  const tmdbKeyRef = useRef(settings.tmdbApiKey)
  tmdbKeyRef.current = settings.tmdbApiKey
  const notifyRef = useRef(settings.notifyNewEpisodes)
  notifyRef.current = settings.notifyNewEpisodes

  useEffect(() => {
    if (!loaded) return
    let cancelled = false
    let running = false
    const api: AiringApi = {
      search: (title) => window.ipcRenderer.invoke('anilist:search', title, 'ANIME') as Promise<{ ok: true; data: AniListMedia[] } | { ok: false; error: string }>,
      airing: (ids) => window.ipcRenderer.invoke('anilist:airing', ids),
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    }
    const seriesApi = (key: string): SeriesApi => ({
      search: (title) => window.ipcRenderer.invoke('tmdb:search', key, title, 'tv') as Promise<{ ok: true; data: TmdbShow[] } | { ok: false; error: string }>,
      details: (id) => window.ipcRenderer.invoke('tmdb:details', key, 'tv', id) as Promise<{ ok: true; data: TmdbShow } | { ok: false; error: string }>,
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    })
    const run = async () => {
      if (running) return
      running = true
      try {
        if (notifyRef.current) {
          const notices = newEpisodes(itemsRef.current)
          if (notices.length > 0) {
            for (const m of noticeMessages(notices)) void window.ipcRenderer.invoke('notify:desktop', m.title, m.body)
            const announced = new Map(notices.map((n) => [n.id, n.episode]))
            skipHistoryRef.current = true
            setItems((prev) => prev.map((i) => (announced.has(i.id) ? { ...i, notifiedEpisode: announced.get(i.id) } as AnyItem : i)))
          }
        }
        const patches = await syncAiring(itemsRef.current, api)
        const key = tmdbKeyRef.current?.trim()
        if (key) patches.push(...await syncSeriesAiring(itemsRef.current, seriesApi(key)))
        if (cancelled || patches.length === 0) return
        const byId = new Map(patches.map((p) => [p.id, p.patch]))
        skipHistoryRef.current = true
        setItems((prev) => prev.map((i) => (byId.has(i.id) ? { ...i, ...byId.get(i.id) } as AnyItem : i)))
      } catch (err) {
        console.warn('[airing] sync failed', err)
      } finally {
        running = false
      }
    }
    void run()
    const timer = window.setInterval(() => void run(), 15 * 60 * 1000)
    return () => { cancelled = true; window.clearInterval(timer) }
    // setItems / skipHistoryRef are stable; the refs carry the latest values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded])
}
