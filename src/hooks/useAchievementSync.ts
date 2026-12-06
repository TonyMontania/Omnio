import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import type { Settings } from '../app/settings'
import { getLanguage, plural, t } from '../i18n'
import type { AnyItem } from '../types'
import { achievementsChanged, hasPsnAccount, hasRaAccount, hasSteamAccount, hasXboxAccount, psnGameFrom, raGameIdFrom, syncAchievementUnlocks, syncErrorText, xboxGameFrom } from '../utils/achievementSync'
import { steamAppIdFromLinks } from '../utils/steamAchievements'

const AUTO_EVERY_MS = 6 * 60 * 60 * 1000

/** Whether a game's achievements can be refreshed from one of the player's accounts. */
export function canSyncAchievements(item: AnyItem, settings: Settings): boolean {
  if (item.categoryId !== 'videojuegos') return false
  const list = item.achievements ?? []
  if (psnGameFrom(list)) return hasPsnAccount(settings)
  if (xboxGameFrom(list)) return hasXboxAccount(settings)
  if (raGameIdFrom(list)) return hasRaAccount(settings)
  return hasSteamAccount(settings) && !!steamAppIdFromLinks(item.storeLinks) && list.some((a) => a.apiName)
}

/**
 * Refreshes a game's unlocks from Steam or RetroAchievements: on request
 * (the game page's Sync button) and quietly when a linked game's page
 * opens, at most every few hours per game. Saves the result, keeps the
 * quick counter in step and updates the open page.
 */
export function useAchievementSync(
  viewing: AnyItem | null,
  settings: Settings,
  setItems: Dispatch<SetStateAction<AnyItem[]>>,
  setViewing: (item: AnyItem) => void,
  setToast: (message: string) => void,
) {
  const lastAuto = useRef(new Map<string, number>())

  const sync = async (item: AnyItem, quiet: boolean): Promise<void> => {
    try {
      const before = item.achievements ?? []
      const next = await syncAchievementUnlocks(before, item.storeLinks, settings, getLanguage())
      if (!achievementsChanged(before, next)) {
        if (!quiet) setToast(t('No new unlocks.'))
        return
      }
      const newly = next.filter((a) => a.unlockedAt && !before.find((b) => b.id === a.id)?.unlockedAt).length
      const updated = {
        ...item,
        achievements: next,
        achievementsUnlocked: String(next.filter((a) => a.unlockedAt).length),
        achievementsTotal: item.achievementsTotal || String(next.length),
      } as AnyItem
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)))
      setViewing(updated)
      if (newly > 0) setToast(plural(newly, '{n} new achievement unlocked.', '{n} new achievements unlocked.'))
      else if (!quiet) setToast(t('Achievements updated.'))
    } catch (e) {
      if (!quiet) setToast(syncErrorText(e, t))
    }
  }

  const viewingId = viewing?.id
  useEffect(() => {
    if (!viewing || settings.achievementAutoSync === false || !canSyncAchievements(viewing, settings)) return
    const last = lastAuto.current.get(viewing.id) ?? 0
    if (Date.now() - last < AUTO_EVERY_MS) return
    lastAuto.current.set(viewing.id, Date.now())
    void sync(viewing, true)
    // Runs when a different game's page opens, not on every edit of it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewingId])

  return { syncAchievements: (item: AnyItem) => sync(item, false) }
}
