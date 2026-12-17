import { renderMiniMarkdown } from '../../types'
import { t } from '../../i18n'

export default function DetailNotes({ notes, label = t('Notes') }: { notes?: string; label?: string }) {
  if (!notes) return null
  return (
    <div className="field-group">
      <label>{label}</label>
      <div className="notes-preview" dangerouslySetInnerHTML={{ __html: renderMiniMarkdown(notes) }} />
    </div>
  )
}
