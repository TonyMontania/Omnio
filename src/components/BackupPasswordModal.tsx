// Asks for the password of an encrypted backup: twice when making one,
// once when opening one. onSubmit returns an error to show, or null.

import { useState } from 'react'
import { t } from '../i18n'

interface Props {
  mode: 'set' | 'enter'
  onSubmit: (password: string) => Promise<string | null>
  onClose: () => void
}

const MIN = 8

export default function BackupPasswordModal({ mode, onSubmit, onClose }: Props) {
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const problem = mode === 'set'
    ? (password.length < MIN ? t('Use at least {n} characters.', { n: MIN }) : password !== again ? t('The two passwords are different.') : null)
    : (password ? null : '')

  const submit = async () => {
    if (problem !== null || busy) return
    setBusy(true)
    setError(null)
    const err = await onSubmit(password)
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form
        className="modal-panel backup-password-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); void submit() }}
      >
        <div className="modal-header">
          <h2>{mode === 'set' ? t('Encrypted backup') : t('This backup is encrypted')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body backup-password-body">
          <p className="hint">
            {mode === 'set'
              ? t('Choose a password. Without it the backup can\'t be opened, not even by you: there is no way to recover it, so keep it somewhere safe.')
              : t('Enter the password you chose when you made it.')}
          </p>
          <label>
            {t('Password')}
            <input type={show ? 'text' : 'password'} value={password} autoFocus autoComplete={mode === 'set' ? 'new-password' : 'current-password'} onChange={(e) => { setPassword(e.target.value); setError(null) }} />
          </label>
          {mode === 'set' && (
            <label>
              {t('Repeat the password')}
              <input type={show ? 'text' : 'password'} value={again} autoComplete="new-password" onChange={(e) => setAgain(e.target.value)} />
            </label>
          )}
          <label className="backup-password-show">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            {t('Show password')}
          </label>
          {(error || (mode === 'set' && problem && password)) && <p className="backup-password-error" role="alert">{error ?? problem}</p>}
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="submit" className="primary-btn" disabled={problem !== null || busy}>
            {busy ? t('Working…') : mode === 'set' ? t('Save encrypted backup') : t('Open backup')}
          </button>
        </div>
      </form>
    </div>
  )
}
