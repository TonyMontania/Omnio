import { useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from 'react'
import type { AnyItem } from '../types'
import type { Settings } from '../app/settings'
import { fillEmpty, lookUp, type AutoFillKeys } from '../utils/autoFill'
import { assetBasename, downloadImageAsset } from '../utils/files'
import { t } from '../i18n'

interface Options {
  loaded: boolean
  items: AnyItem[]
  settings: Settings
  setItems: Dispatch<SetStateAction<AnyItem[]>>
  skipHistoryRef: MutableRefObject<boolean>
  setToast: (msg: string) => void
}

// AniList asks for a gentle pace; the other sources are fine with it too.
const GAP_MS = 1500

/**
 * Looks up titles added with just a name (see utils/autoFill) one at a
 * time, and fills in what they leave empty. A source that doesn't answer
 * is tried again next time Omnio opens. These updates don't become undo
 * steps, so undoing the add still removes the title in one go.
 */
export function useAutoFill({ loaded, items, settings, setItems, skipHistoryRef, setToast }: Options) {
  const itemsRef = useRef(items)
  itemsRef.current = items
  const keysRef = useRef<AutoFillKeys>({})
  keysRef.current = { tmdb: settings.tmdbApiKey, igdbId: settings.igdbClientId, igdbSecret: settings.igdbClientSecret }
  const toastRef = useRef(setToast)
  toastRef.current = setToast
  const running = useRef(false)
  const tried = useRef(new Set<string>())

  const pending = items.some((i) => i.autoFillPending && !tried.current.has(i.id))

  useEffect(() => {
    if (!loaded || !pending || running.current) return
    running.current = true
    void (async () => {
      try {
        for (;;) {
          const item = itemsRef.current.find((i) => i.autoFillPending && !tried.current.has(i.id))
          if (!item) break
          tried.current.add(item.id)
          const r = await lookUp(item, keysRef.current, (ch, ...args) => window.ipcRenderer.invoke(ch, ...args))
          if (r.kind === 'failed') continue
          if (r.kind === 'found') {
            const { found } = r
            const [cover, banner] = await Promise.all([
              found.coverUrl && !item.cover ? downloadImageAsset(found.coverUrl, item.categoryId, 'cover', assetBasename(item.title, 'cover')) : null,
              found.bannerUrl && !item.bannerImage ? downloadImageAsset(found.bannerUrl, item.categoryId, 'banner', assetBasename(item.title, 'banner')) : null,
            ])
            const still = itemsRef.current.find((i) => i.id === item.id)
            if (!still) {
              for (const p of [cover, banner]) if (p) void window.ipcRenderer.invoke('image:delete', p)
              continue
            }
            // A cover you set meanwhile wins; the downloaded one doesn't stay on disk.
            if (cover && still.cover) void window.ipcRenderer.invoke('image:delete', cover)
            if (banner && still.bannerImage) void window.ipcRenderer.invoke('image:delete', banner)
            skipHistoryRef.current = true
            setItems((prev) => prev.map((i) => {
              if (i.id !== item.id) return i
              const next = { ...i, ...fillEmpty(i, found.patch), autoFillPending: undefined } as AnyItem
              if (cover && !i.cover) next.cover = cover
              if (banner && !i.bannerImage) next.bannerImage = banner
              return next
            }))
            toastRef.current(t('Filled in "{title}" from {source}', { title: item.title, source: found.source }))
          } else {
            skipHistoryRef.current = true
            setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, autoFillPending: undefined } as AnyItem : i)))
            toastRef.current(t('No exact match for "{title}". Open it to search by hand.', { title: item.title }))
          }
          await new Promise((res) => setTimeout(res, GAP_MS))
        }
      } finally {
        running.current = false
      }
    })()
    // setItems / skipHistoryRef are stable; the refs carry the latest values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, pending])
}
