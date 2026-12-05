// Settings > Behavior: your own statuses for one library at a time. Each
// has a name and the built-in status it counts as. Names save when you
// leave the box, so typing doesn't rewrite the library on every key.

import { useSortable, arrayMove } from '../hooks/useSortable'
import { GripIcon } from '../icons'
import { useState, type Dispatch, type SetStateAction } from 'react'
import { supportsCustomStatuses, tidyCustomStatuses, type CustomStatus } from '../app/customStatuses'
import type { Settings } from '../app/settings'
import { CATEGORIES } from '../categories'
import { t } from '../i18n'
import { getUniversalStatusOptions } from '../utils/statusUniversal'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

export default function CustomStatusesEditor({ settings, setSettings }: Props) {
  const libraries = CATEGORIES.filter((c) => supportsCustomStatuses(c.id))
  const [library, setLibrary] = useState<string>(libraries[0]?.id ?? '')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const bases = getUniversalStatusOptions(library)
  const list = settings.customStatuses?.[library] ?? []

  const save = (next: CustomStatus[]) => setSettings((s) => {
    const all = { ...(s.customStatuses ?? {}) }
    const clean = tidyCustomStatuses(library, next)
    if (clean.length) all[library] = clean
    else delete all[library]
    return { ...s, customStatuses: all }
  })
  const sort = useSortable(list.length, (from, to) => save(arrayMove(list, from, to)))
  const commitName = (id: string) => {
    const name = drafts[id]
    if (name === undefined) return
    setDrafts((d) => { const next = { ...d }; delete next[id]; return next })
    if (name.trim()) save(list.map((c) => (c.id === id ? { ...c, name } : c)))
  }

  return (
    <div className="custom-statuses">
      <div className="custom-statuses-head">
        <select value={library} onChange={(e) => setLibrary(e.target.value)} aria-label={t('Library')}>
          {libraries.map((c) => {
            const n = settings.customStatuses?.[c.id]?.length ?? 0
            return <option key={c.id} value={c.id}>{n ? `${c.label} (${n})` : c.label}</option>
          })}
        </select>
        <button
          type="button"
          className="secondary-btn"
          onClick={() => save([...list, { id: crypto.randomUUID(), name: t('New status {n}', { n: list.length + 1 }), base: bases[0]?.value ?? '' }])}
        >{t('+ Add status')}</button>
      </div>
      {list.length === 0
        ? <p className="hint">{t('No statuses of your own in this library yet.')}</p>
        : (
          <div className="custom-statuses-list" ref={(el) => { sort.listRef.current = el }}>
            {list.map((c, i) => (
              <div key={c.id} className="custom-statuses-row" {...sort.rowProps(i)}>
                <button {...sort.handleProps(i)}><GripIcon size={14} /></button>
                <input
                  type="text"
                  value={drafts[c.id] ?? c.name}
                  aria-label={t('Status name')}
                  onChange={(e) => setDrafts((d) => ({ ...d, [c.id]: e.target.value }))}
                  onBlur={() => commitName(c.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                />
                <label className="custom-statuses-base">
                  <span>{t('counts as')}</span>
                  <select value={c.base} onChange={(e) => save(list.map((x) => (x.id === c.id ? { ...x, base: e.target.value } : x)))}>
                    {bases.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                  </select>
                </label>
                <button type="button" className="ghost-btn" aria-label={t('Remove {name}', { name: c.name })} onClick={() => save(list.filter((x) => x.id !== c.id))}>{t('Remove')}</button>
              </div>
            ))}
          </div>
        )}
    </div>
  )
}
