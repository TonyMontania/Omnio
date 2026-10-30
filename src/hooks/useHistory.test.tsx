// @vitest-environment jsdom
import { act, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import type { AnyItem, Collection, MusicArtist } from '../types'
import { useHistory } from './useHistory'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const item = (title: string) => ({ id: title, categoryId: 'videojuegos', title, createdAt: 0 } as AnyItem)

// Mounts a tiny component that owns the library state and the hook, and
// exposes both to the test.
function mount() {
  const api = {} as {
    items: AnyItem[]
    toasts: string[]
    setItems: (next: AnyItem[]) => void
    undo: () => void
    redo: () => void
    skip: () => void
  }
  api.toasts = []
  function Harness() {
    const [items, setItems] = useState<AnyItem[]>([item('A')])
    const [collections, setCollections] = useState<Collection[]>([])
    const [musicArtists, setMusicArtists] = useState<MusicArtist[]>([])
    const skipHistoryRef = useRef(false)
    const { undo, redo } = useHistory({
      loaded: true, items, collections, musicArtists, setItems, setCollections, setMusicArtists,
      setToast: (m) => api.toasts.push(m), skipHistoryRef,
    })
    api.items = items
    api.setItems = setItems
    api.undo = undo
    api.redo = redo
    api.skip = () => { skipHistoryRef.current = true }
    return null
  }
  const root = createRoot(document.createElement('div'))
  act(() => root.render(<Harness />))
  return { api, unmount: () => act(() => root.unmount()) }
}

let cleanup: (() => void) | null = null
afterEach(() => { cleanup?.(); cleanup = null })

const titles = (list: AnyItem[]) => list.map((i) => i.title)

describe('useHistory', () => {
  it('undoes and redoes library edits', () => {
    const { api, unmount } = mount()
    cleanup = unmount
    act(() => api.setItems([item('A'), item('B')]))
    act(() => api.setItems([item('A'), item('B'), item('C')]))
    act(() => api.undo())
    expect(titles(api.items)).toEqual(['A', 'B'])
    act(() => api.undo())
    expect(titles(api.items)).toEqual(['A'])
    act(() => api.redo())
    expect(titles(api.items)).toEqual(['A', 'B'])
  })

  it('says so when there is nothing to undo or redo', () => {
    const { api, unmount } = mount()
    cleanup = unmount
    act(() => api.undo())
    act(() => api.redo())
    expect(api.toasts).toEqual(['Nothing to undo', 'Nothing to redo'])
  })

  it('does not record changes made with skipHistoryRef set', () => {
    const { api, unmount } = mount()
    cleanup = unmount
    act(() => { api.skip(); api.setItems([item('A'), item('synced')]) })
    act(() => api.undo())
    expect(titles(api.items)).toEqual(['A', 'synced'])
    expect(api.toasts).toEqual(['Nothing to undo'])
  })
})
