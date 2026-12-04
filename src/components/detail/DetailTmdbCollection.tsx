// The whole TMDb collection a movie belongs to: the ones in your library
// open their page, the rest can be added with one click.

import { useEffect, useState } from 'react'
import { adultCover } from '../../utils/adultContent'
import type { AnyItem } from '../../types'
import { thumbSrc } from '../../types'
import { t } from '../../i18n'
import { PlusIcon } from '../../icons'
import { orderedParts, ownedPart, partYear, posterUrl, type CollectionPart, type TmdbCollection } from '../../utils/tmdbCollection'

export default function DetailTmdbCollection({ name, apiKey, movies, onNavigate, onAdd }: {
  name: string
  apiKey: string
  movies: AnyItem[]
  onNavigate: (id: string) => void
  onAdd: (part: CollectionPart, collection: TmdbCollection) => Promise<void>
}) {
  const [collection, setCollection] = useState<TmdbCollection | null>(null)
  const [adding, setAdding] = useState<number | null>(null)
  const [broken, setBroken] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    let live = true
    setCollection(null)
    void window.ipcRenderer.invoke('tmdb:collection', apiKey, name).then((r) => {
      if (live && r.ok && r.data && r.data.parts.length > 1) setCollection(r.data)
    })
    return () => { live = false }
  }, [apiKey, name])

  if (!collection) return null
  const parts = orderedParts(collection)
  const owned = parts.map((p) => ownedPart(p, movies))
  const missing = owned.filter((o) => !o).length

  return (
    <div className="field-group">
      <label>
        {collection.name}{' '}
        <span className="collection-count">{missing === 0 ? t('all {n} in your library', { n: parts.length }) : t('{owned} of {n} in your library', { owned: parts.length - missing, n: parts.length })}</span>
      </label>
      <div className="cover-strip">
        {parts.map((p, i) => {
          const mine = owned[i]
          const year = partYear(p)
          const label = year ? `${p.title} (${year})` : p.title
          if (mine) {
            return (
              <button key={p.id} type="button" className="cover-strip-item" onClick={() => onNavigate(mine.id)} title={label}>
                {mine.cover ? <img {...adultCover(mine)} src={thumbSrc(mine.cover, 240)} alt={p.title} /> : <div className="cover-strip-placeholder">{p.title.slice(0, 2).toUpperCase()}</div>}
                <span className="cover-strip-title">{p.title}</span>
              </button>
            )
          }
          const poster = broken.has(p.id) ? undefined : posterUrl(p.posterPath, 'w185')
          return (
            <button
              key={p.id}
              type="button"
              className="cover-strip-item collection-missing"
              disabled={adding !== null}
              onClick={async () => { setAdding(p.id); try { await onAdd(p, collection) } finally { setAdding(null) } }}
              title={t('Add {title} to your library', { title: label })}
            >
              {poster ? <img src={poster} alt={p.title} loading="lazy" onError={() => setBroken((b) => new Set(b).add(p.id))} /> : <div className="cover-strip-placeholder">{p.title.slice(0, 2).toUpperCase()}</div>}
              <span className="collection-add" aria-hidden><PlusIcon size={18} /></span>
              <span className="cover-strip-badge">{adding === p.id ? t('Adding…') : year ?? t('Upcoming')}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
