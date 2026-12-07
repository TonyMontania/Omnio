// Import a MyAnimeList / AniList list into the anime and comics libraries:
// from a user's public list by username (Shikimori and Kitsu too), or from
// an XML export. MAL uses
// `<myanimelist>` as the root; each entry lives under either `<anime>` or
// `<manga>`. AniList's export uses the same shape so the same parser covers
// both. Turning entries into items lives in utils/listImport.

import { useMemo, useState } from 'react'
import type { Item } from './types'
import { t } from './i18n'
import { fromAniList, fromKitsu, fromMal, fromShikimori, toItem, type ListEntry, type ListKind } from './utils/listImport'

interface Props {
  existingItems: Item[]
  onImport: (items: Item[]) => void
  onClose: () => void
}

type Parsed = ListEntry
type Source = 'anilist' | 'mal' | 'shikimori' | 'kitsu'

const SOURCES: { id: Source; label: string; channel: 'anilist:user-list' | 'mal:user-list' | 'shikimori:user-list' | 'kitsu:user-list'; read: typeof fromMal }[] = [
  { id: 'anilist', label: 'AniList', channel: 'anilist:user-list', read: fromAniList },
  { id: 'mal', label: 'MyAnimeList', channel: 'mal:user-list', read: fromMal },
  { id: 'shikimori', label: 'Shikimori', channel: 'shikimori:user-list', read: fromShikimori },
  { id: 'kitsu', label: 'Kitsu', channel: 'kitsu:user-list', read: fromKitsu },
]

function text(node: Element | null, selector: string): string | undefined {
  const el = node?.querySelector(selector)
  const t = el?.textContent?.trim()
  return t ? t : undefined
}

// Accepts either the field name MyAnimeList itself exports (series_title,
// series_animedb_id, series_chapters…) OR the field name the AniList
// scraper uses (manga_title, manga_mangadb_id, manga_chapters…). Try each
// in order and return the first hit.
function textAny(node: Element | null, selectors: string[]): string | undefined {
  for (const s of selectors) {
    const v = text(node, s)
    if (v !== undefined) return v
  }
  return undefined
}

function parseXml(xml: string): { entries: Parsed[]; error?: string } {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const err = doc.querySelector('parsererror')
  if (err) return { entries: [], error: t('Not a valid XML file.') }
  const root = doc.querySelector('myanimelist')
  if (!root) return { entries: [], error: t('Root element <myanimelist> is missing. Is this a MAL/AniList export?') }
  const out: Parsed[] = []
  root.querySelectorAll('anime').forEach((el) => {
    const title = textAny(el, ['series_title', 'anime_title'])
    if (!title) return
    const alt = [
      textAny(el, ['series_english', 'anime_english']),
      textAny(el, ['series_synonyms', 'anime_synonyms']),
    ].filter(Boolean) as string[]
    const idStr = textAny(el, ['series_animedb_id', 'anime_animedb_id'])
    const score = textAny(el, ['my_score'])
    const times = textAny(el, ['my_times_watched'])
    out.push({
      kind: 'anime',
      id: idStr ? parseInt(idStr, 10) : undefined,
      title,
      altTitles: alt,
      totalEpisodes: textAny(el, ['series_episodes', 'anime_episodes']),
      watched: textAny(el, ['my_watched_episodes']),
      score: score ? parseFloat(score) : undefined,
      status: textAny(el, ['my_status']),
      startDate: textAny(el, ['my_start_date']),
      finishDate: textAny(el, ['my_finish_date']),
      timesConsumed: times ? parseInt(times, 10) : undefined,
      tags: textAny(el, ['my_tags'])?.split(',').map((s) => s.trim()).filter(Boolean),
      notes: textAny(el, ['my_comments']),
    })
  })
  root.querySelectorAll('manga').forEach((el) => {
    const title = textAny(el, ['series_title', 'manga_title'])
    if (!title) return
    const alt = [
      textAny(el, ['series_english', 'manga_english']),
      textAny(el, ['series_synonyms', 'manga_synonyms']),
    ].filter(Boolean) as string[]
    const idStr = textAny(el, ['series_mangadb_id', 'manga_mangadb_id'])
    const score = textAny(el, ['my_score'])
    const times = textAny(el, ['my_times_read'])
    out.push({
      kind: 'manga',
      id: idStr ? parseInt(idStr, 10) : undefined,
      title,
      altTitles: alt,
      totalChapters: textAny(el, ['series_chapters', 'manga_chapters']),
      totalVolumes: textAny(el, ['series_volumes', 'manga_volumes']),
      readChapters: textAny(el, ['my_read_chapters']),
      readVolumes: textAny(el, ['my_read_volumes']),
      score: score ? parseFloat(score) : undefined,
      status: textAny(el, ['my_status']),
      startDate: textAny(el, ['my_start_date']),
      finishDate: textAny(el, ['my_finish_date']),
      timesConsumed: times ? parseInt(times, 10) : undefined,
      tags: textAny(el, ['my_tags'])?.split(',').map((s) => s.trim()).filter(Boolean),
      notes: textAny(el, ['my_comments']),
    })
  })
  return { entries: out }
}

export default function MalImporter({ existingItems, onImport, onClose }: Props) {
  const [parsed, setParsed] = useState<Parsed[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filename, setFilename] = useState<string>('')
  const [skipExisting, setSkipExisting] = useState(true)
  const [source, setSource] = useState<Source>('anilist')
  const [user, setUser] = useState('')
  const [loading, setLoading] = useState(false)

  // Both lists of a user, anime and manga.
  const loadUser = async () => {
    const name = user.trim()
    if (!name) return
    setError(null)
    setParsed(null)
    setFilename('')
    setLoading(true)
    try {
      const { channel, read } = SOURCES.find((x) => x.id === source)!
      const out: Parsed[] = []
      for (const kind of ['anime', 'manga'] as ListKind[]) {
        const r = await window.ipcRenderer.invoke(channel, name, kind)
        if (!r.ok) throw new Error(r.error ?? 'No answer')
        for (const e of r.data ?? []) {
          const entry = read(e, kind)
          if (entry) out.push(entry)
        }
      }
      if (!out.length) setError(t('{user} has nothing on their list yet, or the list is private.', { user: name }))
      else setParsed(out)
    } catch (e) {
      setError(t('Couldn\'t read the list: {error}', { error: t(e instanceof Error ? e.message : String(e)) }))
    } finally {
      setLoading(false)
    }
  }

  const existingTitles = useMemo(() => {
    const s = new Set<string>()
    for (const it of existingItems) {
      if (it.categoryId === 'anime' || it.categoryId === 'manga' || it.categoryId === 'manhwa' || it.categoryId === 'manhua' || it.categoryId === 'light_novels') {
        s.add(`${it.categoryId === 'anime' ? 'anime' : 'manga'}::${it.title.toLowerCase().trim()}`)
      }
    }
    return s
  }, [existingItems])

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    setParsed(null)
    const f = e.target.files?.[0]
    if (!f) return
    setFilename(f.name)
    const txt = await f.text()
    const r = parseXml(txt)
    if (r.error) { setError(r.error); return }
    if (r.entries.length === 0) {
      const doc = new DOMParser().parseFromString(txt, 'application/xml')
      const rawCount = doc.querySelectorAll('anime, manga').length
      setError(rawCount > 0
        ? t('Found {rawCount} <anime>/<manga> element(s) but none had a title — this XML uses field names Omnio doesn\'t recognize.', { rawCount: rawCount })
        : t('No <anime> or <manga> entries found.'))
      return
    }
    setParsed(r.entries)
  }

  const toImport = useMemo(() => {
    if (!parsed) return []
    if (!skipExisting) return parsed
    return parsed.filter((p) => !existingTitles.has(`${p.kind}::${p.title.toLowerCase().trim()}`))
  }, [parsed, skipExisting, existingTitles])

  const animeCount = toImport.filter((p) => p.kind === 'anime').length
  const mangaCount = toImport.filter((p) => p.kind === 'manga').length
  const comicsIn = (c: string) => toImport.filter((p) => p.category === c).length
  const skipped = parsed ? parsed.length - toImport.length : 0

  const doImport = () => {
    const items = toImport.map(toItem)
    onImport(items)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel fetch-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Import from MyAnimeList, AniList, Shikimori or Kitsu')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <p className="hint" style={{ marginTop: 0 }}>{t('From a public list: the username is enough.')}</p>
          <form className="mal-user-row" onSubmit={(e) => { e.preventDefault(); void loadUser() }}>
            <span className="seg" role="group" aria-label={t('Source')}>
              {SOURCES.map((x) => (
                <button key={x.id} type="button" className={source === x.id ? 'on' : undefined} onClick={() => setSource(x.id)}>{x.label}</button>
              ))}
            </span>
            <input value={user} onChange={(e) => setUser(e.target.value)} placeholder={t('Username')} aria-label={t('Username')} />
            <button type="submit" className="secondary-btn" disabled={!user.trim() || loading}>{loading ? t('Loading…') : t('Load list')}</button>
          </form>
          {source === 'mal' && <p className="hint">{t('MyAnimeList shows its dates in each user\'s own format, so they aren\'t brought over.')}</p>}
          {source === 'shikimori' && <p className="hint">{t('Shikimori doesn\'t share when you started or finished a title, so dates aren\'t brought over.')}</p>}
          {source === 'kitsu' && <p className="hint">{t('The name in your Kitsu profile\'s address, or the name it shows.')}</p>}
          <p className="hint">{t('Or from an export file.')}</p>
          <p className="hint" style={{ marginTop: 0 }}>
            {t('Works with the native MyAnimeList export (Profile → Export) and with the AniList scraper\'s')}{' '}<code>_anilistanime</code> / <code>_anilistmanga</code>{' '}{t('XML. Unzip the')}
            <code>.gz</code>{' '}{t('if you got one and pick the')}{' '}<code>.xml</code>{' '}{t('here. Imported items land in the')}{' '}<em>{t('Anime')}</em>{' '}{t('and')}{' '}<em>{t('Manga')}</em>{' '}{t('libraries with title, episodes/chapters, rating, status, start/finish dates, tags and notes filled in. Covers and descriptions can be added afterwards using the AniList metadata fetcher.')}
          </p>
          <label className="upload-btn" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
            {filename ? t('Selected: {filename}', { filename: filename }) : t('Choose XML file…')}
            <input type="file" accept=".xml" style={{ display: 'none' }} onChange={handleFile} />
          </label>
          {error && <p className="hint" style={{ color: 'var(--danger)' }}>{error}</p>}
          {parsed && (
            <>
              <div className="mal-import-summary">
                <div><strong>{parsed.length}</strong>{' '}{t('entries parsed')}</div>
                <div><span>{parsed.filter((p) => p.kind === 'anime').length}</span> anime</div>
                <div><span>{parsed.filter((p) => p.kind === 'manga').length}</span> manga</div>
              </div>
              {(comicsIn('manhwa') > 0 || comicsIn('manhua') > 0) && (
                <p className="hint">{t('{manhwa} go to Manhwa and {manhua} to Manhua, by their country.', { manhwa: comicsIn('manhwa'), manhua: comicsIn('manhua') })}</p>
              )}
              {comicsIn('light_novels') > 0 && <p className="hint">{t('{n} light novels go to Light Novels.', { n: comicsIn('light_novels') })}</p>}
              <label className="mal-skip">
                <input type="checkbox" checked={skipExisting} onChange={(e) => setSkipExisting(e.target.checked)} />
                {t('Skip titles that already exist in your library (case-insensitive match)')}
              </label>
              <div className="mal-import-summary">
                <div><strong>{toImport.length}</strong>{' '}{t('ready to import')}</div>
                {skipped > 0 && <div className="hint">{t('{skipped} skipped as duplicates', { skipped: skipped })}</div>}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" className="secondary-btn" onClick={onClose}>{t('Cancel')}</button>
                <button type="button" className="primary" onClick={doImport} disabled={toImport.length === 0}
                  style={{ background: 'var(--accent)', color: '#1a1408', padding: '8px 16px', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: 600 }}>
                  {t('Import {toImport} · {animeCount} anime, {mangaCount} manga', { toImport: toImport.length, animeCount: animeCount, mangaCount: mangaCount })}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
