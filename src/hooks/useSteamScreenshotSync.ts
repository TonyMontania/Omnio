import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import type { Settings } from '../app/settings'
import { plural } from '../i18n'
import type { AnyItem } from '../types'
import { isTauriHost } from '../utils/ipc-shim'
import { importSteamShots, listSteamShots, newShots, steamShotsAppId } from '../utils/steamScreenshots'

/**
 * When the player opts in, opening a game linked to Steam brings in the
 * screenshots Steam took of it since last time (once per game per session).
 */
export function useSteamScreenshotSync(
  viewing: AnyItem | null,
  settings: Settings,
  setItems: Dispatch<SetStateAction<AnyItem[]>>,
  setViewing: (item: AnyItem) => void,
  setToast: (message: string) => void,
) {
  const checked = useRef(new Set<string>())
  const viewingId = viewing?.id
  useEffect(() => {
    if (!viewing || !settings.steamScreenshotsAuto || !isTauriHost()) return
    const appid = steamShotsAppId(viewing)
    if (!appid || checked.current.has(viewing.id)) return
    checked.current.add(viewing.id)
    const item = viewing
    void (async () => {
      try {
        const fresh = newShots(await listSteamShots(appid), item.screenshots ?? [])
        if (fresh.length === 0) return
        const { added } = await importSteamShots(fresh, item.categoryId, item.title.trim())
        if (added.length === 0) return
        let updated: AnyItem | null = null
        setItems((prev) => prev.map((i) => {
          if (i.id !== item.id) return i
          updated = { ...i, screenshots: [...added, ...(i.screenshots ?? [])] } as AnyItem
          return updated
        }))
        if (updated) setViewing(updated)
        setToast(plural(added.length, '{n} screenshot brought in from Steam.', '{n} screenshots brought in from Steam.'))
      } catch {
        // Steam not installed or the folder unreadable: nothing to bring in.
      }
    })()
    // Runs when a different game's page opens, not on every edit of it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewingId, settings.steamScreenshotsAuto])
}
