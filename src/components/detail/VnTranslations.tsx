// Translations of a VN per language: official release, fan patch or
// machine translation, complete or partial, out or announced. Checked
// on VNDB on demand; the result is kept with the VN.

import { useState } from 'react'
import type { VnItem } from '../../types'
import { vnLangLabel } from '../../types'
import { t } from '../../i18n'
import { formatDay } from '../../utils/format'
import { originalLanguage, translationsFrom, type VndbRelease } from '../../utils/vnTranslations'

interface Props {
  item: VnItem
  onPatch?: (patch: Partial<VnItem>) => void
}

const STATUS_LABEL = { official: 'Official', fan: 'Fan translation', machine: 'Machine translation' } as const

export default function VnTranslations({ item, onPatch }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const list = item.vnTranslations ?? []
  const id = item.vndbId?.trim()
  if (!id && list.length === 0) return null

  const check = async () => {
    if (!id || !onPatch) return
    setBusy(true); setError(null)
    try {
      const res = await window.ipcRenderer.invoke('vndb:releases', id) as { ok: boolean; data?: VndbRelease[]; error?: string }
      if (!res?.ok) throw new Error(res?.error ?? t('VNDB did not answer.'))
      const releases = res.data ?? []
      onPatch({
        vnTranslations: translationsFrom(releases, id, item.vnOriginalLanguage || originalLanguage(releases)),
        vnTranslationsCheckedAt: new Date().toISOString().slice(0, 10),
      })
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="field-group vn-translations">
      <div className="vn-translations-head">
        <label>{t('Translations')}</label>
        {item.vnTranslationsCheckedAt && <span className="hint">{t('Checked {date}', { date: formatDay(item.vnTranslationsCheckedAt) })}</span>}
        {id && onPatch && (
          <button type="button" className="secondary-btn" disabled={busy} onClick={() => void check()}>
            {busy ? t('Checking…') : list.length || item.vnTranslationsCheckedAt ? t('Check again') : t('Check on VNDB')}
          </button>
        )}
      </div>
      {error && <p className="save-files-error">{error}</p>}
      {item.vnTranslationsCheckedAt && list.length === 0 && <p className="hint">{t('No translations on VNDB yet.')}</p>}
      {list.length > 0 && (
        <ul className="vn-translations-list">
          {list.map((tr) => (
            <li key={tr.lang}>
              <span className="vn-translations-lang">{vnLangLabel(tr.lang)}</span>
              <span className={`vn-translations-status ${tr.status}`}>{t(STATUS_LABEL[tr.status])}</span>
              <span className="hint">
                {[tr.partial ? t('Partial') : null, tr.upcoming ? (tr.released ? t('Coming {date}', { date: formatDay(tr.released) }) : t('Announced')) : tr.released ? formatDay(tr.released) : null].filter(Boolean).join(' · ')}
              </span>
              {tr.releaseId && <a className="hint" href={`https://vndb.org/${tr.releaseId}`} target="_blank" rel="noopener noreferrer">{tr.title ?? tr.releaseId}</a>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
