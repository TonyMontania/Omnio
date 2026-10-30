import { useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from 'react'
import type { AnyItem, Collection, MusicArtist } from '../types'
import { t } from '../i18n'

// Undo / redo covers library data only — settings and panel state are not undoable.
interface HistorySnap { items: AnyItem[]; collections: Collection[]; artists: MusicArtist[] }

interface Options {
  loaded: boolean
  items: AnyItem[]
  collections: Collection[]
  musicArtists: MusicArtist[]
  setItems: Dispatch<SetStateAction<AnyItem[]>>
  setCollections: Dispatch<SetStateAction<Collection[]>>
  setMusicArtists: Dispatch<SetStateAction<MusicArtist[]>>
  setToast: (message: string) => void
  /** Set to true before a change that shouldn't become an undo step. */
  skipHistoryRef: MutableRefObject<boolean>
}

/**
 * Keeps up to 40 snapshots of the library for Ctrl+Z / Ctrl+Y. Changes that
 * aren't user edits (loading, sync, asset renames) set `skipHistoryRef.current`
 * first so they don't become an undo step.
 */
export function useHistory({ loaded, items, collections, musicArtists, setItems, setCollections, setMusicArtists, setToast, skipHistoryRef }: Options) {
  const historyRef = useRef<HistorySnap[]>([])
  const redoRef = useRef<HistorySnap[]>([])
  const prevSnapRef = useRef<HistorySnap | null>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipHistoryRef.current) { skipHistoryRef.current = false; prevSnapRef.current = { items, collections, artists: musicArtists }; return }
    if (prevSnapRef.current) {
      historyRef.current.push(prevSnapRef.current)
      if (historyRef.current.length > 40) historyRef.current.shift()
      redoRef.current = []
    }
    prevSnapRef.current = { items, collections, artists: musicArtists }
  }, [items, collections, musicArtists, loaded])

  const restore = (snap: HistorySnap) => {
    skipHistoryRef.current = true
    setItems(snap.items)
    setCollections(snap.collections)
    setMusicArtists(snap.artists)
  }

  const undo = () => {
    const prev = historyRef.current.pop()
    if (!prev) { setToast(t('Nothing to undo')); return }
    if (prevSnapRef.current) redoRef.current.push(prevSnapRef.current)
    restore(prev)
    setToast(t('Undone'))
  }

  const redo = () => {
    const next = redoRef.current.pop()
    if (!next) { setToast(t('Nothing to redo')); return }
    if (prevSnapRef.current) historyRef.current.push(prevSnapRef.current)
    restore(next)
    setToast(t('Redone'))
  }

  return { undo, redo }
}
