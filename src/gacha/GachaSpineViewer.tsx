// Plays a skin's animated model (Spine) full screen: it idles, a click on
// it plays its touch reaction, and every animation the skin has can be
// picked. Where the game ships the skin differently per store (Google
// Play's is censored, ONE store's isn't), both can be switched between.
// The Spine player is loaded the first time one opens.

import { useEffect, useRef, useState } from 'react'
import type { SpinePlayer } from '@esotericsoftware/spine-player'
import { loadSpineInfo, MAD_STORES, restingAnimation, touchAnimation, type GalleryItem, type SpineInfo } from './gallery'
import { t } from '../i18n'

interface Props {
  spine: NonNullable<GalleryItem['spine']>
  title: string
  onClose: () => void
}

export default function GachaSpineViewer({ spine, title, onClose }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const player = useRef<SpinePlayer | null>(null)
  const [store, setStore] = useState(spine.versions.find((v) => v.store === 'google')?.store ?? spine.versions[0].store)
  const [info, setInfo] = useState<SpineInfo | null>(null)
  const [anim, setAnim] = useState('')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // The chosen store's files and animations.
  useEffect(() => {
    let live = true
    const version = spine.versions.find((v) => v.store === store) ?? spine.versions[0]
    setInfo(null)
    setReady(false)
    setError('')
    loadSpineInfo(version, spine.background)
      .then((i) => { if (live) { setInfo(i); setAnim(restingAnimation(i.animations) ?? '') } })
      .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : String(e)) })
    return () => { live = false }
  }, [spine, store])

  // The player, made again when the files change.
  useEffect(() => {
    if (!info || !host.current) return
    let live = true
    const el = host.current
    void Promise.all([import('@esotericsoftware/spine-player'), import('@esotericsoftware/spine-player/dist/spine-player.css')]).then(([{ SpinePlayer }]) => {
      if (!live) return
      player.current = new SpinePlayer(el, {
        binaryUrl: info.skel,
        atlasUrl: info.atlas,
        animation: restingAnimation(info.animations),
        showControls: false,
        showLoading: true,
        premultipliedAlpha: false,
        alpha: true,
        backgroundColor: '#00000000',
        preserveDrawingBuffer: false,
        ...(info.background ? { backgroundImage: { url: info.background } } : {}),
        success: () => { if (live) setReady(true) },
        error: (_p, msg) => { if (live) setError(msg) },
      })
    }).catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : String(e)) })
    return () => {
      live = false
      player.current?.dispose()
      player.current = null
      el.replaceChildren()
    }
  }, [info])

  const play = (name: string) => {
    setAnim(name)
    if (ready && name) player.current?.setAnimation(name, true)
  }
  const touch = () => {
    const state = player.current?.animationState
    const reaction = info && touchAnimation(info.animations)
    if (!ready || !state || !reaction || !anim) return
    state.setAnimation(0, reaction, false)
    state.addAnimation(0, anim, true, 0)
  }

  // Animations come grouped ("basic/idle", "asmr/loop_01"): one list per group.
  const groups = new Map<string, string[]>()
  for (const a of info?.animations ?? []) {
    const g = a.includes('/') ? a.slice(0, a.indexOf('/')) : ''
    groups.set(g, [...(groups.get(g) ?? []), a])
  }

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
          {info && info.animations.length > 1 && (
            <select value={anim} onChange={(e) => play(e.target.value)} aria-label={t('Animation')}>
              {[...groups].map(([g, list]) => (
                g
                  ? <optgroup key={g} label={g}>{list.map((a) => <option key={a} value={a}>{a.slice(g.length + 1)}</option>)}</optgroup>
                  : list.map((a) => <option key={a} value={a}>{a}</option>)
              ))}
            </select>
          )}
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="gacha-spine-stage" ref={host} onClick={touch} title={info && touchAnimation(info.animations) ? t('Touch it to make it react') : undefined} />
        {!ready && !error && <p className="hint gacha-spine-note">{t('Loading the animated model…')}</p>}
        {error && <p className="gacha-import-error gacha-spine-note">{t('Couldn\'t play the model: {error}', { error })}</p>}
      </div>
    </div>
  )
}
