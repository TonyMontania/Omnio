// A run's video: a link to it, or a small field to add one.

import { useState } from 'react'
import { t } from '../i18n'
import { LinkIcon, PencilIcon } from '../icons'
import { cleanVideoUrl, videoSite } from './videoLinks'

interface Props {
  url?: string
  onSave: (url: string | undefined) => void
}

export default function RunVideo({ url, onSave }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(url ?? '')
  const bad = draft.trim() !== '' && !cleanVideoUrl(draft)

  if (editing) {
    const save = () => {
      if (bad) return
      onSave(cleanVideoUrl(draft))
      setEditing(false)
    }
    return (
      <span className="run-video-edit">
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }}
          placeholder="https://youtu.be/…"
          aria-label={t('Video link')}
          aria-invalid={bad}
        />
        <button type="button" className="secondary-btn compact" disabled={bad} onClick={save}>{t('Save')}</button>
      </span>
    )
  }

  if (!url) {
    return <button type="button" className="ghost-btn compact" onClick={() => { setDraft(''); setEditing(true) }}>{t('+ Video')}</button>
  }
  return (
    <span className="run-video">
      <a href={url} target="_blank" rel="noopener noreferrer" title={url}><LinkIcon size={12} /> {videoSite(url)}</a>
      <button type="button" className="icon-btn" aria-label={t('Edit video link')} title={t('Edit video link')} onClick={() => { setDraft(url); setEditing(true) }}><PencilIcon size={12} /></button>
    </span>
  )
}
