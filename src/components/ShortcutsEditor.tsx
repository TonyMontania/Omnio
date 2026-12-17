import { useEffect, useRef, useState } from 'react'
import { KEYBOARD_ACTIONS, formatCombo } from '../utils/keyboardActions'
import { t } from '../i18n'

interface Props {
  overrides: Record<string, string>
  onChange: (next: Record<string, string>) => void
}

export default function ShortcutsEditor({ overrides, onChange }: Props) {
  const [recordingId, setRecordingId] = useState<string | null>(null)
  const rowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!recordingId) return
    const cancel = () => setRecordingId(null)
    const capture = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { cancel(); return }
      const combo = formatCombo(e)
      if (!combo) return
      e.preventDefault()
      e.stopPropagation()
      onChange({ ...overrides, [recordingId]: combo })
      setRecordingId(null)
    }
    window.addEventListener('keydown', capture, true)
    return () => window.removeEventListener('keydown', capture, true)
  }, [recordingId, overrides, onChange])

  const reset = (id: string) => {
    const next = { ...overrides }
    delete next[id]
    onChange(next)
  }
  const disable = (id: string) => {
    onChange({ ...overrides, [id]: '' })
  }
  const resetAll = () => onChange({})

  return (
    <div className="shortcuts-editor" ref={rowRef}>
      <div className="shortcuts-editor-head">
        <p className="hint" style={{ margin: 0, flex: 1 }}>
          {t('Click')}{' '}<b>{t('Record')}</b>{' '}{t('and press a keystroke to rebind an action. Press')}{' '}<kbd>{t('Esc')}</kbd>{' '}{t('to cancel a recording. Empty binding = the action is disabled entirely.')}
        </p>
        <button type="button" className="secondary-btn" onClick={resetAll}>{t('Reset all to defaults')}</button>
      </div>
      <ul className="shortcuts-editor-list">
        {KEYBOARD_ACTIONS.map((action) => {
          const bound = overrides[action.id] !== undefined ? overrides[action.id] : action.defaultCombo
          const overridden = overrides[action.id] !== undefined
          const disabled = bound === ''
          const isRecording = recordingId === action.id
          return (
            <li key={action.id} className="shortcut-row">
              <div className="shortcut-row-label">
                <div className="shortcut-row-title">{action.label}</div>
                <div className="shortcut-row-desc">{action.description}</div>
              </div>
              <div className="shortcut-row-combo">
                {isRecording
                  ? <span className="shortcut-recording">{t('Press a key…')}</span>
                  : disabled
                    ? <span className="shortcut-disabled">{t('Disabled')}</span>
                    : <kbd className={overridden ? 'shortcut-kbd overridden' : 'shortcut-kbd'}>{bound}</kbd>}
              </div>
              <div className="shortcut-row-actions">
                <button
                  type="button"
                  className={isRecording ? 'pill active' : 'pill'}
                  onClick={() => setRecordingId(isRecording ? null : action.id)}
                >{isRecording ? t('Cancel') : t('Record')}</button>
                <button type="button" className="pill" onClick={() => disable(action.id)} disabled={disabled}>{t('Disable')}</button>
                <button type="button" className="pill" onClick={() => reset(action.id)} disabled={!overridden}>{t('Reset')}</button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
