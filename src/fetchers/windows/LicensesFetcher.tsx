// Fetch metadata → MangaUpdates: who publishes the series in English
// (MangaUpdates) and in Spanish, country by country (Spanish Wikipedia).
// Looks up as soon as it opens; new editions come ticked and are added
// to the Licenses list of the editor when Done is pressed.

import { useEffect, useState } from 'react'
import type { AnyItem } from '../../types'
import type { License } from '../../types/entities'
import { t } from '../../i18n'
import { lookupLicenses } from '../../utils/licenses'
import { isTauriHost } from '../../utils/ipc-shim'
import FetchWindow from './FetchWindow'
import FetchErrorNote from '../../components/FetchErrorNote'

interface Props {
  item: Pick<AnyItem, 'title' | 'categoryId' | 'alternativeTitles' | 'mangaupdatesId' | 'releaseYear'>
  value: License[]
  onChange: (next: License[]) => void
  onClose: () => void
}

const key = (l: License) => `${l.lang}:${l.publisher.toLowerCase()}`

export default function LicensesFetcher({ item, value, onChange, onClose }: Props) {
  const [found, setFound] = useState<License[] | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [error, setError] = useState('')
  const have = new Set(value.map(key))

  useEffect(() => {
    if (!isTauriHost() || !item.title.trim()) return
    let live = true
    lookupLicenses(item)
      .then((list) => {
        if (!live) return
        setFound(list)
        setPicked(new Set(list.map(key).filter((k) => !have.has(k))))
      })
      .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : String(e)) })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const add = () => {
    const fresh = (found ?? []).filter((l) => picked.has(key(l)) && !have.has(key(l)))
    if (fresh.length) onChange([...value, ...fresh])
    onClose()
  }
  const toggle = (k: string) => setPicked((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n })

  return (
    <FetchWindow
      title={t('Publishers in English and Spanish')}
      onClose={onClose}
      onDone={add}
    >
      <p className="hint">{t('Who publishes it in English (from MangaUpdates) and in Spanish, country by country (from Wikipedia in Spanish).')}</p>
      {!isTauriHost() ? <p className="hint">{t('Looking up publishers needs the desktop app.')}</p>
        : !item.title.trim() ? <p className="hint">{t('Give it a title first')}</p>
        : error ? <FetchErrorNote error={error} source="MangaUpdates" />
        : found === null ? <p className="hint">{t('Looking up…')}</p>
        : found.length === 0 ? <p className="hint">{t('No English or Spanish edition found. You can add it by hand.')}</p>
        : (
          <ul className="fetch-pick-list">
            {found.map((l) => {
              const k = key(l)
              const already = have.has(k)
              return (
                <li key={k}>
                  <label className={already ? 'is-done' : ''}>
                    <input type="checkbox" checked={already || picked.has(k)} disabled={already} onChange={() => toggle(k)} />
                    <span className="fetch-pick-main">{l.publisher}</span>
                    <span className="fetch-pick-meta">
                      {l.lang === 'en' ? t('English') : t('Spanish')}
                      {l.countries?.length ? ` · ${l.countries.join(', ')}` : ''}
                      {already ? ` · ${t('Already added')}` : ''}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        )}
    </FetchWindow>
  )
}
