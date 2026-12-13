// Free-form tags input. Enter (or the Add button) commits the current draft.

import { XIcon } from '../../icons'
import { useState } from 'react'
import { t } from '../../i18n'

export default function TagEditor({ tags, onAdd, onRemove, label = t('Tags'), placeholder = t('Add tag') }: { tags: string[]; onAdd: (v: string) => void; onRemove: (i: number) => void; label?: string; placeholder?: string }) {
  const [input, setInput] = useState('')
  const handleAdd = () => { if (!input.trim()) return; onAdd(input.trim()); setInput('') }

  return (
    <div className="field-group">
      <label>{label}</label>
      <div className="tag-list-input">
        <input
          placeholder={placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAdd() } }}
        />
        <button type="button" onClick={handleAdd}>{t('Add')}</button>
      </div>
      {tags.length > 0 && (
        <div className="tag-pill-list">
          {tags.map((tag, i) => <span key={i} className="tag-pill">{tag}<button type="button" onClick={() => onRemove(i)} aria-label={t('Remove {name}', { name: tag })}><XIcon size={12} /></button></span>)}
        </div>
      )}
    </div>
  )
}
