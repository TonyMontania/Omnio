// The Gallery tab of a character's page: its art in the source's own
// sections, each folding open, a grid of thumbnails that open full size
// (animated ones play there; animated models play in their own viewer,
// shown by the wiki's picture of that outfit where there's one), and a
// link to the gallery's page. Galleries, their pictures and clips are kept
// for offline as they load; animated models when opened, or all at once.

import { useEffect, useState } from 'react'
import type { GachaGame } from '../types/gacha'
import { galleryKey, galleryUrls, loadGallery, loadSpineInfo, swapGallery, type Gallery, type GalleryItem } from './gallery'
import { keepOffline, keepPage, loadKeptPage, swapKept } from './webMirror'
import ImageLightbox from '../components/ImageLightbox'
import GachaSpineViewer from './GachaSpineViewer'
import { FigureIcon } from '../icons'
import { plural, t } from '../i18n'
import { isTauriHost } from '../utils/ipc-shim'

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
  const [model, setModel] = useState<{ item: GalleryItem; title: string } | null>(null)

  const [models, setModels] = useState<{ done: number; total: number; failed: number } | null>(null)

  // The kept copy opens at once; with a connection the gallery is read
  // again, kept, and every picture and clip saved for offline.
  useEffect(() => {
    let live = true
    setGallery(null)
    setError('')
    setModels(null)
    const key = galleryKey(game, name, id)
    const show = async (g: Gallery, download: boolean) => {
      const kept = await keepOffline(galleryUrls(g), download)
      if (live) setGallery(swapGallery(g, swapKept(kept)))
    }
    void (async () => {
      const saved = await loadKeptPage<Gallery>(key)
      const hasSaved = !!saved?.sections?.length
      if (hasSaved) await show(saved, false)
      try {
        const fresh = await loadGallery(game, name, id)
        void keepPage(key, fresh)
        if (!hasSaved && live) setGallery(fresh)
        await show(fresh, true)
      } catch (e: unknown) {
        if (live && !hasSaved) setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => { live = false }
  }, [game.preset, game.wiki, (game.wikis ?? []).join(','), name, id, attempt]) // eslint-disable-line react-hooks/exhaustive-deps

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
  const modelItems = gallery.sections.flatMap((s) => s.items).filter((i) => i.spine)
  const modelCount = modelItems.reduce((n, i) => n + (i.spine?.versions.length ?? 0), 0)
  // Every animated model's files, kept so they play offline.
  const keepModels = async () => {
    let done = 0
    let failed = 0
    setModels({ done, total: modelCount, failed })
    for (const item of modelItems) {
      for (const v of item.spine?.versions ?? []) {
        try {
          const info = await loadSpineInfo(v, item.spine?.background ?? false)
          if (/^https?:/i.test(info.skel)) failed++
        } catch {
          failed++
        }
        setModels({ done: ++done, total: modelCount, failed })
      }
    }
  }
  const host = (url: string) => { try { return new URL(url).host } catch { return url } }
  const toggle = (i: number) => setOpen((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const shown = viewing ? gallery.sections[viewing.section] : null

  return (
    <div className="gacha-gallery">
      <p className="gacha-gallery-head hint">
        <span>{plural(total, '{n} picture or clip', '{n} pictures and clips')}</span>
        <a href={gallery.page} target="_blank" rel="noopener noreferrer">{t('See it on {site} ↗', { site: host(gallery.page) })}</a>
      </p>
      {modelCount > 0 && isTauriHost() && (
        <p className="gacha-gallery-head hint">
          {models
            ? models.done < models.total
              ? <span>{t('Saving the animated models… {done} of {total}', { done: models.done, total: models.total })}</span>
              : <span>{models.failed ? t('Animated models saved; {n} couldn\'t be, they\'ll be tried when opened.', { n: models.failed }) : t('Animated models saved: they play offline.')}</span>
            : <span>{t('Each animated model is saved when you open it.')}</span>}
          {!models && <button type="button" className="secondary-btn compact" onClick={() => void keepModels()}>{plural(modelCount, 'Save the model now', 'Save all {n} models now')}</button>}
        </p>
      )}
      {gallery.sections.map((s, i) => (
        <section key={`${s.title}-${i}`} className={open.has(i) ? 'gacha-gallery-section open' : 'gacha-gallery-section'}>
          <button type="button" className="gacha-lore-head" aria-expanded={open.has(i)} onClick={() => toggle(i)}>
            {t(s.title)}<span className="seg-count">{s.items.length}</span>
          </button>
          {open.has(i) && (
            <ul className="gacha-gallery-grid">
              {s.items.map((item, j) => (
                <li key={`${item.spine?.key ?? item.url}-${j}`}>
                  <button type="button" className="gacha-gallery-item" onClick={() => (item.spine ? setModel({ item, title: item.caption ? `${t(s.title)} · ${t(item.caption)}` : t(s.title) }) : setViewing({ section: i, index: j }))} title={item.caption}>
                    {item.video && !item.thumb
                      ? <video src={item.url} muted preload="metadata" playsInline />
                      : item.thumb || item.url
                        ? <img src={item.thumb ?? item.url} alt={item.caption ?? ''} loading="lazy" referrerPolicy="no-referrer" />
                        : <span className="gacha-gallery-model"><FigureIcon size={40} /></span>}
                    {item.video && <span className="gacha-gallery-clip">{t('Clip')}</span>}
                    {item.spine && <span className="gacha-gallery-clip">{item.spine.versions.length > 1 ? t('Animated · {n} versions', { n: item.spine.versions.length }) : t('Animated')}</span>}
                    {item.caption && <span className="gacha-gallery-caption">{t(item.caption)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {model?.item.spine && <GachaSpineViewer spine={model.item.spine} title={model.title} onClose={() => setModel(null)} />}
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
