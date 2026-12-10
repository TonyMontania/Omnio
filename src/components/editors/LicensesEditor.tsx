// Who publishes the series in English and in Spanish: looked up from
// MangaUpdates and the Spanish Wikipedia, or written by hand.

import { useState } from 'react'
import type { AnyItem } from '../../types'
import type { License } from '../../types/entities'
import { t } from '../../i18n'
import { lookupLicenses } from '../../utils/licenses'
import { isTauriHost } from '../../utils/ipc-shim'

interface Props {
  value: License[]
  onChange: (next: License[]) => void
  item: Pick<AnyItem, 'title' | 'categoryId' | 'alternativeTitles' | 'mangaupdatesId' | 'releaseYear'>
}

/** Countries as typed, applied when leaving the field so commas can be written. */
function CountriesInput({ countries, onChange }: { countries?: string[]; onChange: (next: string[] | undefined) => void }) {
  const joined = countries?.join(', ') ?? ''
  const [text, setText] = useState<string | null>(null)
  const apply = () => {
    if (text === null) return
    const list = text.split(',').map((x) => x.trim()).filter(Boolean)
    onChange(list.length ? list : undefined)
    setText(null)
  }
  return (
    <input
      value={text ?? joined}
      placeholder={t('Countries (optional)')}
      aria-label={t('Countries')}
      onChange={(e) => setText(e.target.value)}
      onBlur={apply}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply() } }}
    />
  )
}

export default function LicensesEditor({ value, onChange, item }: Props) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  const lookUp = async () => {
    setBusy(true); setNote('')
    try {
      const found = await lookupLicenses(item)
      const key = (l: License) => `${l.lang}:${l.publisher.toLowerCase()}`
      const have = new Set(value.map(key))
      const fresh = found.filter((l) => !have.has(key(l)))
      if (fresh.length) onChange([...value, ...fresh])
      setNote(found.length ? (fresh.length ? '' : t('Nothing new found.')) : t('No English or Spanish edition found. You can add it by hand.'))
    } finally {
      setBusy(false)
    }
  }
  const patch = (i: number, next: Partial<License>) => onChange(value.map((l, j) => (j === i ? { ...l, ...next } : l)))

  return (
    <div className="field-group">
      <div className="game-store-head">
        <label>{t('Published in English or Spanish')}</label>
        <div style={{ display: 'flex', gap: 6 }}>
          {isTauriHost() && <button type="button" className="secondary-btn" disabled={busy || !item.title.trim()} onClick={() => void lookUp()}>{busy ? t('Looking up…') : t('Look up')}</button>}
          <button type="button" className="secondary-btn" onClick={() => onChange([...value, { lang: 'es', publisher: '' }])}>{t('+ Add')}</button>
        </div>
      </div>
      {value.length === 0 ? (
        <p className="hint">{t('Who publishes it in English (from MangaUpdates) and in Spanish, country by country (from Wikipedia in Spanish).')}</p>
      ) : (
        <ul className="game-purchase-list">
          {value.map((l, i) => (
            <li key={i} className="game-purchase license-row">
              <select value={l.lang} aria-label={t('Language')} onChange={(e) => patch(i, { lang: e.target.value as License['lang'] })}>
                <option value="en">{t('English')}</option>
                <option value="es">{t('Spanish')}</option>
              </select>
              <input value={l.publisher} placeholder={t('Publisher')} aria-label={t('Publisher')} onChange={(e) => patch(i, { publisher: e.target.value })} />
              <CountriesInput countries={l.countries} onChange={(countries) => patch(i, { countries })} />
              <button type="button" className="game-store-remove" onClick={() => onChange(value.filter((_, j) => j !== i))} title={t('Remove')} aria-label={t('Remove')}>✕</button>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="hint">{note}</p>}
    </div>
  )
}
