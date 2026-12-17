// Shared shell for every metadata fetcher. Callers only wire up how to
// search and how to apply a hit; state, loading UI, Escape handling,
// auto-search on mount and the results live here. Hits come back best
// match first, and when they have covers they show as a grid.

import { useEffect, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { isExactMatch, parseRankQuery, rankHits } from '../utils/searchRank'
import FetchErrorNote from './FetchErrorNote'

export interface FetcherHit {
  key: string | number
  title: string
  sub?: string
  thumbUrl?: string
  desc?: string
  /** Other names it goes by, so a search for any of them finds it. */
  alt?: (string | null | undefined)[]
  /** Release year (or a date that starts with it), to tell remakes apart. */
  year?: number | string | null
}

/** The cover's proportions in the grid: book or poster, album, or banner. */
export type ThumbShape = 'poster' | 'square' | 'wide'

export interface FetcherResult<T> {
  ok: boolean
  data?: T[]
  error?: string
}

interface Props<T> {
  title: string
  hint?: ReactNode
  placeholder?: string
  initialQuery: string
  disabled?: boolean
  disabledMessage?: ReactNode
  autoSearch?: boolean
  onSearch: (query: string) => Promise<FetcherResult<T>>
  onApply: (hit: T) => Promise<void>
  renderHit: (hit: T) => FetcherHit
  thumbShape?: ThumbShape
  /** The service's name for error messages; defaults to the title's first part. */
  source?: string
  onClose: () => void
}

export function FetcherModal<T>({
  title, hint, placeholder, initialQuery, disabled, disabledMessage,
  autoSearch = true, onSearch, onApply, renderHit, thumbShape = 'poster', source, onClose,
}: Props<T>) {
  const [query, setQuery] = useState(initialQuery ?? '')
  const [results, setResults] = useState<T[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [applyingKey, setApplyingKey] = useState<string | number | null>(null)
  // The query the shown results answer, for marking exact matches.
  const [searched, setSearched] = useState('')

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const doSearch = async () => {
    if (disabled || !query.trim()) return
    const q = query.trim()
    setLoading(true); setError(null)
    // "Berserk (1997)": sources get the title, the year only orders the hits.
    const parsed = parseRankQuery(q)
    const r = await onSearch(parsed.yearExplicit ? parsed.text : q)
    setLoading(false)
    if (r.ok) {
      const fields = (hit: T) => { const m = renderHit(hit); return { titles: [m.title, ...(m.alt ?? [])], year: m.year } }
      setResults(rankHits(r.data ?? [], q, fields))
      setSearched(q)
    } else setError(r.error ?? t('Search failed'))
  }

  useEffect(() => {
    if (autoSearch && !disabled && (initialQuery ?? '').trim()) doSearch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleApply = async (hit: T) => {
    const meta = renderHit(hit)
    setApplyingKey(meta.key)
    setError(null)
    try { await onApply(hit) }
    catch (e) { setError(e instanceof Error ? e.message : String(e)) }
    finally { setApplyingKey(null) }
  }

  // Covers make a grid; sources that mostly have none keep the list.
  const grid = results.length > 0 && results.filter((h) => renderHit(h).thumbUrl).length * 2 >= results.length

  // No overlay-click dismiss on purpose — a stray outside click while
  // typing a search would lose the query. Esc and the ✕ still close.
  return (
    <div className="modal-overlay">
      <div className={grid ? 'modal-panel fetch-modal wide' : 'modal-panel fetch-modal'} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          {disabled && disabledMessage && (
            <p className="hint" style={{ color: 'var(--danger)' }}>{disabledMessage}</p>
          )}
          {hint && <p className="hint" style={{ marginTop: 0 }}>{hint}</p>}
          <div className="fetch-search-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') doSearch() }}
              placeholder={placeholder ?? t('Search…')}
              disabled={disabled}
              autoFocus
            />
            <button type="button" className="secondary-btn" onClick={doSearch} disabled={disabled || loading}>
              {loading ? t('Searching…') : t('Search')}
            </button>
          </div>
          {error && <FetchErrorNote error={error} source={source ?? title.split(' · ')[0]} />}
          {!loading && !error && results.length === 0 && query && !disabled && (
            <p className="hint">{t('No matches. Try a different spelling.')}</p>
          )}
          {results.length > 0 && grid && (
            <>
              <p className="hint fetch-hit-count">{t('{n} results · best match first', { n: results.length })}</p>
              <ul className={`fetch-hit-grid ${thumbShape}`}>
                {results.map((hit) => {
                  const m = renderHit(hit)
                  const exact = isExactMatch(searched, [m.title, ...(m.alt ?? [])])
                  return (
                    <li key={m.key}>
                      <button
                        type="button"
                        className={exact ? 'fetch-hit-tile exact' : 'fetch-hit-tile'}
                        onClick={() => handleApply(hit)}
                        disabled={applyingKey !== null}
                        title={m.desc ? (m.desc.length > 400 ? t('{desc}…', { desc: m.desc.slice(0, 400) }) : m.desc) : m.title}
                      >
                        <div className="fetch-hit-cover">
                          <span>{m.title.charAt(0)}</span>
                          {m.thumbUrl && (
                            <img
                              src={m.thumbUrl}
                              alt=""
                              loading="lazy"
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                            />
                          )}
                          {exact && <span className="fetch-hit-badge">{t('Exact match')}</span>}
                          {applyingKey === m.key && <span className="fetch-hit-applying">{t('Applying…')}</span>}
                        </div>
                        <div className="fetch-hit-title">{m.title}</div>
                        {m.sub && <div className="fetch-hit-sub">{m.sub}</div>}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
          {results.length > 0 && !grid && (
            <ul className="anilist-results">
              {results.map((hit) => {
                const m = renderHit(hit)
                return (
                  <li key={m.key}>
                    <button type="button" className="anilist-hit" onClick={() => handleApply(hit)} disabled={applyingKey !== null}>
                      <div className="anilist-thumb">
                        <span>{m.title.charAt(0)}</span>
                        {m.thumbUrl && (
                          <img
                            src={m.thumbUrl}
                            alt=""
                            loading="lazy"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                          />
                        )}
                      </div>
                      <div className="anilist-text">
                        <div className="anilist-title">{m.title}</div>
                        {m.sub && <div className="anilist-sub">{m.sub}</div>}
                        {m.desc && <div className="anilist-desc">{m.desc.length > 180 ? t('{desc}…', { desc: m.desc.slice(0, 180) }) : m.desc}</div>}
                      </div>
                      {applyingKey === m.key && <span className="anilist-applying">{t('Applying…')}</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
