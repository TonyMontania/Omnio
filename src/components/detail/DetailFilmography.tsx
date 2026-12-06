// The rest of a director's or actor's movies, next to your library:
// "7 of 12 watched". With a TMDb key it lists their whole filmography
// and the missing ones can be added; without one, the movies in your
// library that credit them.

import { useEffect, useMemo, useState } from 'react'
import { adultCover } from '../../utils/adultContent'
import type { AnyItem } from '../../types'
import { thumbSrc } from '../../types'
import { getLanguage, t } from '../../i18n'
import { isTauriHost } from '../../utils/ipc-shim'
import { CheckIcon, PlusIcon } from '../../icons'
import { partYear, posterUrl, type CollectionPart } from '../../utils/tmdbCollection'
import { filmographyCount, filmographyEntries, isWatched, libraryFilms, peopleOf, type Person, type PersonMovies } from '../../utils/filmography'

export default function DetailFilmography({ movie, apiKey, movies, onNavigate, onAdd }: {
  movie: AnyItem
  apiKey?: string
  movies: AnyItem[]
  onNavigate: (id: string) => void
  onAdd?: (part: CollectionPart) => Promise<void>
}) {
  const people = useMemo(() => peopleOf(movie), [movie])
  const [person, setPerson] = useState<Person | null>(people[0] ?? null)
  const [credits, setCredits] = useState<PersonMovies | null>(null)
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState<number | null>(null)
  const [broken, setBroken] = useState<Set<number>>(() => new Set())
  const key = apiKey?.trim()
  const online = !!key && isTauriHost()

  useEffect(() => { setPerson(people[0] ?? null) }, [people])

  useEffect(() => {
    setCredits(null)
    if (!online || !person) return
    let live = true
    setLoading(true)
    void Promise.resolve(window.ipcRenderer.invoke('tmdb:person-movies', key, person.name, person.role, getLanguage()) as Promise<{ ok: boolean; data?: PersonMovies | null } | undefined>)
      .then((r) => { if (live && r?.ok && r.data && r.data.parts.length > 0) setCredits(r.data) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [online, key, person])

  if (!person) return null
  const others = movies.filter((m) => m.id !== movie.id)

  const picker = people.length > 1 && (
    <div className="filmography-people">
      {people.map((p) => (
        <button
          key={`${p.role}-${p.name}`}
          type="button"
          className={p === person ? 'pill active' : 'pill'}
          onClick={() => setPerson(p)}
          title={p.role === 'director' ? t('Director') : t('Actor')}
        >
          {p.name}
        </button>
      ))}
    </div>
  )

  if (credits) {
    const entries = filmographyEntries(credits.parts, movies)
    const { watched, total } = filmographyCount(entries)
    return (
      <div className="filmography">
        {picker}
        <p className="filmography-count">
          {person.role === 'director'
            ? t('{watched} of {total} movies directed by {name} watched', { watched, total, name: credits.name })
            : t('{watched} of {total} movies with {name} watched', { watched, total, name: credits.name })}
        </p>
        <div className="cover-strip">
          {entries.map(({ part, mine, watched: seen }) => {
            const year = partYear(part)
            const label = year ? `${part.title} (${year})` : part.title
            if (mine) {
              return (
                <button key={part.id} type="button" className="cover-strip-item" onClick={() => onNavigate(mine.id)} title={mine.title}>
                  {mine.cover ? <img {...adultCover(mine)} src={thumbSrc(mine.cover, 240)} alt={mine.title} /> : <div className="cover-strip-placeholder">{mine.title.slice(0, 2).toUpperCase()}</div>}
                  {seen && <span className="filmography-seen" aria-label={t('Watched')}><CheckIcon size={12} /></span>}
                  <span className="cover-strip-badge">{year ?? t('Upcoming')}</span>
                </button>
              )
            }
            const poster = broken.has(part.id) ? undefined : posterUrl(part.posterPath, 'w185')
            return (
              <button
                key={part.id}
                type="button"
                className="cover-strip-item collection-missing"
                disabled={!onAdd || adding !== null}
                onClick={async () => { if (!onAdd) return; setAdding(part.id); try { await onAdd(part) } finally { setAdding(null) } }}
                title={t('Add {title} to your library', { title: label })}
              >
                {poster ? <img src={poster} alt={part.title} loading="lazy" onError={() => setBroken((b) => new Set(b).add(part.id))} /> : <div className="cover-strip-placeholder">{part.title.slice(0, 2).toUpperCase()}</div>}
                {onAdd && <span className="collection-add" aria-hidden><PlusIcon size={18} /></span>}
                <span className="cover-strip-badge">{adding === part.id ? t('Adding…') : year ?? t('Upcoming')}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const mine = libraryFilms(person, others)
  return (
    <div className="filmography">
      {picker}
      {loading ? (
        <p className="filmography-count">{t('Loading…')}</p>
      ) : mine.length === 0 ? (
        <p className="filmography-count">{t('No other movies by {name} in your library.', { name: person.name })}</p>
      ) : (
        <>
          <p className="filmography-count">
            {t('{n} more in your library, {watched} watched', { n: mine.length, watched: mine.filter(isWatched).length })}
          </p>
          <div className="cover-strip">
            {mine.map((m) => (
              <button key={m.id} type="button" className="cover-strip-item" onClick={() => onNavigate(m.id)} title={m.title}>
                {m.cover ? <img {...adultCover(m)} src={thumbSrc(m.cover, 240)} alt={m.title} /> : <div className="cover-strip-placeholder">{m.title.slice(0, 2).toUpperCase()}</div>}
                {isWatched(m) && <span className="filmography-seen" aria-label={t('Watched')}><CheckIcon size={12} /></span>}
                {m.releaseYear && <span className="cover-strip-badge">{m.releaseYear}</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
