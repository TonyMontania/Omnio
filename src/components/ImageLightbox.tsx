// Full-screen image viewer. Click any image thumbnail to open — screenshots
// gallery (Games) and volume-covers gallery (Manga family) both use it so
// the small thumb view isn't the only way to see them, and the Gacha
// character gallery, whose clips play here. Esc / click-outside / ← →
// arrows to navigate when passed a list. Pictures zoom with the wheel, a
// double click or the buttons, and drag around once zoomed.

import { useEffect, useCallback } from 'react'
import { assetSrc } from '../types'
import { useZoomPan } from './useZoomPan'
import ZoomControls from './ZoomControls'
import { t } from '../i18n'

type Props = {
  images: { src: string; caption?: string; label?: string; video?: boolean }[]
  index: number
  onIndex: (i: number) => void
  onClose: () => void
}

export default function ImageLightbox({ images, index, onIndex, onClose }: Props) {
  const prev = useCallback(() => onIndex((index - 1 + images.length) % images.length), [index, images.length, onIndex])
  const next = useCallback(() => onIndex((index + 1) % images.length), [index, images.length, onIndex])
  const z = useZoomPan()
  const { reset } = z

  // Each picture opens fitted.
  useEffect(() => { reset() }, [index, reset])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (z.zoomed) reset(); else onClose() }
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, prev, next, z.zoomed, reset])

  const cur = images[index]
  if (!cur) return null
  const resolved = assetSrc(cur.src) ?? cur.src

  return (
    <div className="lightbox-overlay" onClick={onClose}>
      {images.length > 1 && (
        <button type="button" className="lightbox-nav prev" onClick={(e) => { e.stopPropagation(); prev() }} title={t('Previous (←)')}>‹</button>
      )}
      <figure className="lightbox-figure" onClick={(e) => e.stopPropagation()}>
        {cur.video
          ? <video key={resolved} src={resolved} controls autoPlay loop playsInline />
          : (
            <div
              className={z.zoomed ? 'lightbox-zoom zoomed' : 'lightbox-zoom'}
              ref={z.frame}
              {...z.handlers}
              onDoubleClick={(e) => {
                if (z.zoomed) { reset(); return }
                const r = e.currentTarget.getBoundingClientRect()
                z.zoomAt(2.5, e.clientX - r.left, e.clientY - r.top)
              }}
            >
              <img
                src={resolved}
                alt={cur.caption ?? cur.label ?? ''}
                draggable={false}
                style={{ transform: `translate(${z.zoom.x}px, ${z.zoom.y}px) scale(${z.zoom.scale})` }}
              />
            </div>
          )}
        {(cur.caption || cur.label) && (
          <figcaption className="lightbox-caption">
            {cur.label && <span className="lightbox-label">{cur.label}</span>}
            {cur.caption && <span>{cur.caption}</span>}
            {images.length > 1 && <span className="lightbox-index">{index + 1} / {images.length}</span>}
          </figcaption>
        )}
      </figure>
      {images.length > 1 && (
        <button type="button" className="lightbox-nav next" onClick={(e) => { e.stopPropagation(); next() }} title={t('Next (→)')}>›</button>
      )}
      {!cur.video && <ZoomControls z={z} className="lightbox-zoom-controls" />}
      <button type="button" className="lightbox-close" onClick={onClose} title={t('Close (Esc)')}>✕</button>
    </div>
  )
}
