// A library's status picker with your own statuses added after the
// built-in ones. Picking one of yours sets the status it counts as and
// records your pick; picking a built-in one clears it.

import { useContext } from 'react'
import { EditorCustomStatusContext } from '../../app/customStatuses'
import { t } from '../../i18n'

interface Props<T extends string> {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

export default function StatusSelect<T extends string>({ options, value, onChange }: Props<T>) {
  const custom = useContext(EditorCustomStatusContext)
  const own = custom.list.find((c) => c.id === custom.value && c.base === value)
  return (
    <select
      value={own ? `custom:${own.id}` : value}
      onChange={(e) => {
        const v = e.target.value
        if (v.startsWith('custom:')) {
          const pick = custom.list.find((c) => `custom:${c.id}` === v)
          if (!pick) return
          onChange(pick.base as T)
          custom.set(pick.id)
        } else {
          onChange(v as T)
          custom.set('')
        }
      }}
    >
      {options.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
      {custom.list.length > 0 && (
        <optgroup label={t('Your statuses')}>
          {custom.list.map((c) => <option key={c.id} value={`custom:${c.id}`}>{c.name}</option>)}
        </optgroup>
      )}
    </select>
  )
}
