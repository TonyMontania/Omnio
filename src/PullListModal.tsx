// The week's comics: new issues of the Western Comics you follow (linked
// to Metron and not finished or dropped), week by week. Comics come out
// on Wednesdays; the list can be copied as a shopping list.

import { useEffect, useMemo, useState } from 'react'
import type { AnyItem } from './types'
import { plural, t } from './i18n'
import { formatDay } from './utils/format'
import { followedSeries, metronReady, weekIssues, weekOf, type MetronAuth, type MetronIssueHit } from './utils/metron'
import { isTauriHost } from './utils/ipc-shim'
import { CopyIcon } from './icons'

interface Props {
  items: AnyItem[]
  auth: MetronAuth
  onOpenItem: (item: AnyItem) => void
  onClose: () => void
}

/** Metron allows 30 requests a minute; a pull list rarely needs more. */
const MAX_SERIES = 25

interface Row { item: AnyItem; issues: MetronIssueHit[] }

export default function PullListModal({ items, auth, onOpenItem, onClose }: Props) {
  const [offset, setOffset] = useState(0)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const followed = useMemo(() => followedSeries(items).slice(0, MAX_SERIES), [items])
  const week = useMemo(() => { const d = new Date(); d.setDate(d.getDate() + offset * 7); return weekOf(d) }, [offset])
  const { metronUser, metronPassword } = auth
  const ready = isTauriHost() && metronReady(auth)

  useEffect(() => {
    if (!ready || !followed.length) return
    let live = true
    setRows(null); setError('')
    void (async () => {
      const found: Row[] = []
      try {
        for (const item of followed) {
          const r = await weekIssues({ metronUser, metronPassword }, item.metronId!, week)
          if (r.results?.length) found.push({ item, issues: r.results })
          if (!live) return
        }
        setRows(found)
      } catch (e) {
        if (live) setError(String(e instanceof Error ? e.message : e))
      }
    })()
    return () => { live = false }
  }, [ready, followed, week, metronUser, metronPassword])

  const total = rows?.reduce((n, r) => n + r.issues.length, 0) ?? 0
  const copy = async () => {
    if (!rows) return
    const text = rows.flatMap((r) => r.issues.map((i) => `${r.item.title} #${i.number ?? '?'}`)).join('\n')
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 720, width: '94vw', maxHeight: '85vh' }}>
        <div className="modal-header">
          <h2>{t('Weekly pull list')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body" style={{ overflowY: 'auto' }}>
          {!isTauriHost() ? (
            <p className="hint">{t('The pull list works in the desktop app.')}</p>
          ) : !metronReady(auth) ? (
            <p className="hint">{t('Add your Metron username and password in Settings → Integrations to see each week\'s releases.')}</p>
          ) : followed.length === 0 ? (
            <p className="hint">{t('No comics to follow yet. Fill a Western Comic from the Metron search, and while it isn\'t completed or dropped its new issues show up here.')}</p>
          ) : (
            <>
              <div className="pull-week">
                <button type="button" className="secondary-btn" onClick={() => setOffset((o) => o - 1)} aria-label={t('Previous week')}>‹</button>
                <strong>{t('Wednesday {date}', { date: formatDay(week.wednesday) })}</strong>
                <button type="button" className="secondary-btn" onClick={() => setOffset((o) => o + 1)} aria-label={t('Next week')}>›</button>
                {offset !== 0 && <button type="button" className="ghost-btn" onClick={() => setOffset(0)}>{t('This week')}</button>}
                {rows && total > 0 && (
                  <button type="button" className="ghost-btn pull-copy" onClick={() => void copy()}>
                    <CopyIcon size={14} />{copied ? t('Copied') : t('Copy list')}
                  </button>
                )}
              </div>
              {error && <p className="save-files-error">{error}</p>}
              {!rows && !error && <p className="hint">{t('Looking up this week\'s releases…')}</p>}
              {rows && (total === 0 ? (
                <p className="hint">{t('Nothing new this week from the {n} series you follow.', { n: followed.length })}</p>
              ) : (
                <>
                  <p className="hint">{plural(total, '{n} issue this week', '{n} issues this week')}</p>
                  <ul className="pull-list">
                    {rows.flatMap(({ item, issues }) => issues.map((issue) => (
                      <li key={issue.id}>
                        {issue.image ? <img src={issue.image} alt="" loading="lazy" /> : <span className="pull-cover" />}
                        <div>
                          <button type="button" className="link-btn" onClick={() => { onOpenItem(item); onClose() }}>{item.title}</button>
                          <span>{' #'}{issue.number ?? '?'}</span>
                          {issue.store_date && <div className="hint">{formatDay(issue.store_date)}</div>}
                        </div>
                      </li>
                    )))}
                  </ul>
                </>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
