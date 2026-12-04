// The Gallery tab of a character's page: its wiki's pictures and clips in
// the wiki's own sections, each folding open, a grid of thumbnails that
// open full size (clips play there), and links to the gallery's page and,
// where the source has one, to its animation viewer.

import { useEffect, useState } from 'react'
import type { GachaGame } from '../types/gacha'
import { loadGallery, type Gallery } from './gallery'
import ImageLightbox from '../components/ImageLightbox'
import { plural, t } from '../i18n'

interface Props {
  game: GachaGame
  name: string
  id?: string
}

/** Sections open from the start; the rest fold so long galleries stay short. */
const OPEN_FIRST = 3

export default function GachaGallery({ game, name, id }: Props) {
  const [gallery, setGallery] = useState<Gallery | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [open, setOpen] = useState<Set<number>>(new Set(Array.from({ length: OPEN_FIRST }, (_, i) => i)))
  const [viewing, setViewing] = useState<{ section: number; index: number } | null>(null)

  useEffect(() => {
    let live = true
    setGallery(null)
    setError('')
    loadGallery(game, name, id)
      .then((g) => { if (live) setGallery(g) })
      .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : String(e)) })
    return () => { live = false }
  }, [game.preset, name, id, attempt]) // eslint-disable-line react-hooks/exhaustive-deps

  if (error) {
    return (
      <div className="gacha-unit-empty">
        <p className="gacha-import-error">{t('Couldn\'t load the gallery: {error}', { error: t(error) })}</p>
        <button type="button" className="secondary-btn compact" onClick={() => setAttempt((n) => n + 1)}>{t('Try again')}</button>
      </div>
    )
  }
  if (!gallery) return <p className="hint">{t('Loading the gallery…')}</p>

  const total = gallery.sections.reduce((n, s) => n + s.items.length, 0)
  const host = (url: string) => { try { return new URL(url).host } catch { return url } }
  const toggle = (i: number) => setOpen((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const shown = viewing ? gallery.sections[viewing.section] : null

  return (
    <div className="gacha-gallery">
      <p className="gacha-gallery-head hint">
        <span>{plural(total, '{n} picture or clip', '{n} pictures and clips')}</span>
        <a href={gallery.page} target="_blank" rel="noopener noreferrer">{t('See it on {site} ↗', { site: host(gallery.page) })}</a>
        {gallery.viewer && <a href={gallery.viewer} target="_blank" rel="noopener noreferrer">{t('Animated models on {site} ↗', { site: host(gallery.viewer) })}</a>}
      </p>
      {gallery.sections.map((s, i) => (
        <section key={`${s.title}-${i}`} className={open.has(i) ? 'gacha-gallery-section open' : 'gacha-gallery-section'}>
          <button type="button" className="gacha-lore-head" aria-expanded={open.has(i)} onClick={() => toggle(i)}>
            {t(s.title)}<span className="seg-count">{s.items.length}</span>
          </button>
          {open.has(i) && (
            <ul className="gacha-gallery-grid">
              {s.items.map((item, j) => (
                <li key={item.url}>
                  <button type="button" className="gacha-gallery-item" onClick={() => setViewing({ section: i, index: j })} title={item.caption}>
                    {item.video && !item.thumb
                      ? <video src={item.url} muted preload="metadata" playsInline />
                      : <img src={item.thumb ?? item.url} alt={item.caption ?? ''} loading="lazy" referrerPolicy="no-referrer" />}
                    {item.video && <span className="gacha-gallery-clip">{t('Clip')}</span>}
                    {item.caption && <span className="gacha-gallery-caption">{item.caption}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {shown && viewing && (
        <ImageLightbox
          images={shown.items.map((x) => ({ src: x.url, caption: x.caption, label: t(shown.title), video: x.video }))}
          index={viewing.index}
          onIndex={(index) => setViewing({ section: viewing.section, index })}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  )
}
