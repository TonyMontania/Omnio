// Plays an animated model (Spine) full screen: it idles, a click on it
// plays its touch reaction, and every animation it has can be picked.
// Where the game ships a skin differently per store (Make Drama: Google
// Play's is censored, ONE store's isn't), both can be switched between.
// The wheel or the buttons zoom in and dragging moves around; the model
// is drawn again at each size, so it stays sharp. Each game's models are
// made with their own Spine version, and that version's player is loaded
// the first time one opens.

import { useEffect, useRef, useState } from 'react'
import { loadSpineInfo, MAD_STORES, playableAnimations, restingAnimation, touchAnimation, type GalleryItem, type SpineInfo } from './gallery'
import { detectSpineRuntime, playSpine, type SpineModel } from './spineRuntime'
import { useZoomPan } from '../components/useZoomPan'
import ZoomControls from '../components/ZoomControls'
import { t } from '../i18n'

interface Props {
  spine: NonNullable<GalleryItem['spine']>
  title: string
  onClose: () => void
}

/** Past this the canvas gets too big to draw smoothly. */
const MAX_ZOOM = 4

async function readAtlas(atlas: string): Promise<string | undefined> {
  try {
    const r = await fetch(atlas)
    return r.ok ? await r.text() : undefined
  } catch {
    return undefined
  }
}

export default function GachaSpineViewer({ spine, title, onClose }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const player = useRef<SpineModel | null>(null)
  const [store, setStore] = useState(spine.versions.find((v) => v.store === 'google')?.store ?? spine.versions[0].store)
  const [info, setInfo] = useState<SpineInfo | null>(null)
  const [animations, setAnimations] = useState<string[]>([])
  const [anim, setAnim] = useState('')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const z = useZoomPan(MAX_ZOOM)
  const { reset } = z

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (z.zoomed) reset()
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, z.zoomed, reset])

  // The chosen version's files.
  useEffect(() => {
    let live = true
    const version = spine.versions.find((v) => v.store === store) ?? spine.versions[0]
    setInfo(null)
    setReady(false)
    setError('')
    reset()
    loadSpineInfo(version, spine.background)
      .then((i) => { if (live) setInfo(i) })
      .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : String(e)) })
    return () => { live = false }
  }, [spine, store, reset])

  // The player, made again when the files change.
  useEffect(() => {
    if (!info || !host.current) return
    let live = true
    let made: SpineModel | null = null
    const el = host.current
    void (async () => {
      try {
        const [version, atlasText] = await Promise.all([detectSpineRuntime(info.skel), readAtlas(info.atlas)])
        if (!live) return
        made = await playSpine(version, el, { skel: info.skel, atlas: info.atlas, background: info.background, backgroundArea: info.backgroundArea, atlasText })
        if (!live) { made.dispose(); return }
        player.current = made
        // Make Drama's folders list the animations; the rest are read off the model.
        const list = info.animations.length ? info.animations : playableAnimations(made.animations)
        const rest = (info.idle && list.includes(info.idle) ? info.idle : restingAnimation(list)) ?? ''
        setAnimations(list)
        setAnim(rest)
        if (rest) made.setAnimation(rest, true)
        setReady(true)
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => {
      live = false
      made?.dispose()
      player.current = null
      el.replaceChildren()
    }
  }, [info])

  const play = (name: string) => {
    setAnim(name)
    if (ready && name) player.current?.setAnimation(name, true)
  }
  const reaction = info?.touch && animations.includes(info.touch) ? info.touch : touchAnimation(animations)
  const touch = () => {
    if (z.wasDrag() || !ready || !reaction || !anim) return
    player.current?.react(reaction, anim)
  }

  // Animations come grouped ("basic/idle", "asmr/loop_01"): one list per group.
  const groups = new Map<string, string[]>()
  for (const a of animations) {
    const g = a.includes('/') ? a.slice(0, a.indexOf('/')) : ''
    groups.set(g, [...(groups.get(g) ?? []), a])
  }
  const { scale, x, y } = z.zoom

  return (
    <div className="lightbox-overlay gacha-spine-overlay" onClick={onClose}>
      <div className="gacha-spine-panel" onClick={(e) => e.stopPropagation()}>
        <div className="gacha-spine-bar">
          <strong>{title}</strong>
          {spine.versions.length > 1 && (
            <span className="gacha-spine-stores" role="group" aria-label={t('Version')}>
              {spine.versions.map((v) => (
                <button key={v.store} type="button" className={v.store === store ? 'pill active' : 'pill'} onClick={() => setStore(v.store)}>{MAD_STORES[v.store] ?? v.store}</button>
              ))}
            </span>
          )}
          {animations.length > 1 && (
            <select value={anim} onChange={(e) => play(e.target.value)} aria-label={t('Animation')}>
              {[...groups].map(([g, list]) => (
                g
                  ? <optgroup key={g} label={g}>{list.map((a) => <option key={a} value={a}>{a.slice(g.length + 1)}</option>)}</optgroup>
                  : list.map((a) => <option key={a} value={a}>{a}</option>)
              ))}
            </select>
          )}
          <ZoomControls z={z} max={MAX_ZOOM} />
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div
          className={z.zoomed ? 'gacha-spine-stage zoomed' : 'gacha-spine-stage'}
          ref={z.frame}
          {...z.handlers}
          onClick={touch}
          title={reaction ? t('Touch it to make it react') : undefined}
        >
          {/* Grows with the zoom, so the player draws the model bigger rather than stretching it. */}
          <div className="gacha-spine-canvas" ref={host} style={{ width: `${scale * 100}%`, height: `${scale * 100}%`, transform: `translate(${x}px, ${y}px)` }} />
        </div>
        {!ready && !error && <p className="hint gacha-spine-note">{t('Loading the animated model…')}</p>}
        {error && <p className="gacha-import-error gacha-spine-note">{t('Couldn\'t play the model: {error}', { error: t(error) })}</p>}
      </div>
    </div>
  )
}
