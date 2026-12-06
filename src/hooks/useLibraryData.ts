import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import type { AnyItem, Collection, MusicArtist } from '../types'
import type { ArcadeGame } from '../types/arcade'
import type { GachaGame } from '../types/gacha'
import type { SmartList } from '../types/smartLists'
import type { Playlist } from '../types/playlists'
import type { TierList } from '../types/tierLists'
import { DEFAULT_SETTINGS, type Settings } from '../app/settings'
import { ChangeTracker, type Tombstone } from '../utils/changeTracker'
import {
  assetSwap, mergeSavedSettings, migrateArtists, migrateItems, moveConcertsToArtists,
  renameArtistAssets, renameCollectionAssets, renameItemAssets, stripHowLongToBeat, type AssetSwap,
} from '../data/loadLibrary'

interface SavedLibrary {
  items: AnyItem[]
  collections: Collection[]
  artists?: MusicArtist[]
  settings?: Settings
  customOrders?: Record<string, string[]>
  arcadeGames?: ArcadeGame[]
  gachaGames?: GachaGame[]
  smartLists?: SmartList[]
  playlists?: Playlist[]
  tierLists?: TierList[]
  deletions?: Tombstone[]
}

interface Options {
  /** Shared with useHistory: loading and asset renames aren't undo steps. */
  skipHistoryRef: MutableRefObject<boolean>
  /** Called after settings load, for the UI to apply startup choices. */
  onSettingsLoaded: (settings: Settings) => void
  /** Called when the backend renamed asset files, for open editors to follow. */
  onAssetsRenamed: (swap: AssetSwap) => void
}

/**
 * The library and its settings: loads them from disk on start (and on F5
 * through `loadFromDisk`), and saves every change. Each save records
 * change dates and deletions (see changeTracker.ts).
 */
export function useLibraryData({ skipHistoryRef, onSettingsLoaded, onAssetsRenamed }: Options) {
  const [items, setItems] = useState<AnyItem[]>([])
  const [collections, setCollections] = useState<Collection[]>([])
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [loaded, setLoaded] = useState(false)
  const [musicArtists, setMusicArtists] = useState<MusicArtist[]>([])
  const [arcadeGames, setArcadeGames] = useState<ArcadeGame[]>([])
  const [gachaGames, setGachaGames] = useState<GachaGame[]>([])
  const [smartLists, setSmartLists] = useState<SmartList[]>([])
  const [playlists, setPlaylists] = useState<Playlist[]>([])
  const [tierLists, setTierLists] = useState<TierList[]>([])
  const [customOrders, setCustomOrders] = useState<Record<string, string[]>>({})
  const changeTrackerRef = useRef(new ChangeTracker())

  // The latest callbacks, so a load started earlier still reaches them.
  const callbacks = useRef({ onSettingsLoaded, onAssetsRenamed })
  callbacks.current = { onSettingsLoaded, onAssetsRenamed }

  const loadFromDisk = async ({ applySettings }: { applySettings: boolean }): Promise<void> => {
    const saveImage = async (categoryId: string, kind: string, dataUrl: string, basename?: string) => {
      const rel = await window.ipcRenderer.invoke('image:save', categoryId, kind, dataUrl, basename)
      return typeof rel === 'string' ? rel : null
    }
    const data = await window.ipcRenderer.invoke('data:load') as SavedLibrary | null
    changeTrackerRef.current = new ChangeTracker(data?.deletions ?? [])
    const itemsRes = await migrateItems(data?.items ?? [], saveImage)
    const artistsRes = await migrateArtists(data?.artists ?? [], saveImage)
    const moved = moveConcertsToArtists(itemsRes.list, artistsRes.list)

    skipHistoryRef.current = true
    setItems(stripHowLongToBeat(moved.items))
    setCollections(data?.collections ?? [])
    setMusicArtists(moved.artists)
    setArcadeGames(data?.arcadeGames ?? [])
    setGachaGames(data?.gachaGames ?? [])
    setSmartLists(data?.smartLists ?? [])
    setPlaylists(data?.playlists ?? [])
    setTierLists(data?.tierLists ?? [])
    if (applySettings && data?.settings) {
      const merged = mergeSavedSettings(data.settings)
      setSettings(merged)
      if (merged.httpProxy !== undefined) window.ipcRenderer.invoke('proxy:apply', merged.httpProxy)
      callbacks.current.onSettingsLoaded(merged)
    }
    if (data?.customOrders) setCustomOrders(data.customOrders)
    setLoaded(true)
  }

  useEffect(() => {
    void loadFromDisk({ applySettings: true })
    // Runs once on start; F5 calls loadFromDisk again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!loaded) return
    void (async () => {
      const now = Date.now()
      const tracker = changeTrackerRef.current
      const res = await window.ipcRenderer.invoke('data:save', {
        items: tracker.track('item', items, now),
        collections: tracker.track('collection', collections, now),
        settings,
        artists: tracker.track('artist', musicArtists, now),
        arcadeGames: tracker.track('arcadeGame', arcadeGames, now),
        gachaGames: tracker.track('gachaGame', gachaGames, now),
        smartLists: tracker.track('smartList', smartLists, now),
        playlists: tracker.track('playlist', playlists, now),
        tierLists: tracker.track('tierList', tierLists, now),
        deletions: tracker.deletions(now),
      }) as { ok?: boolean; rewrites?: { from: string; to: string }[] } | boolean
      // The backend renames asset files to match titles; follow those
      // renames here so images keep resolving without a reload.
      const rewrites = (typeof res === 'object' && res?.rewrites) || []
      if (rewrites.length === 0) return
      const swap = assetSwap(rewrites)
      skipHistoryRef.current = true
      setItems((list) => list.map((it) => renameItemAssets(it, swap)))
      setMusicArtists((list) => list.map((a) => renameArtistAssets(a, swap)))
      setCollections((list) => list.map((g) => renameCollectionAssets(g, swap)))
      setArcadeGames((list) => list.map((g) => ({ ...g, cover: swap(g.cover), bannerImage: swap(g.bannerImage), logo: swap(g.logo) })))
      setGachaGames((list) => list.map((g) => ({ ...g, cover: swap(g.cover), units: g.units?.map((u) => ({ ...u, portrait: swap(u.portrait) })) })))
      callbacks.current.onAssetsRenamed(swap)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, collections, settings, musicArtists, arcadeGames, gachaGames, smartLists, playlists, tierLists, loaded])

  return {
    items, setItems, collections, setCollections, settings, setSettings, loaded,
    musicArtists, setMusicArtists, arcadeGames, setArcadeGames, gachaGames, setGachaGames, smartLists, setSmartLists,
    playlists, setPlaylists, tierLists, setTierLists, customOrders, setCustomOrders, loadFromDisk,
  }
}
