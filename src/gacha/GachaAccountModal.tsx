// Adds an account to a game, or edits the current one: its server, its
// UID (each game writes it its own way; Genshin Impact and Star Rail's
// first digit says the server, so it's picked from there) and an
// optional name. Each account keeps its own pulls, roster and plan.

import { useState } from 'react'
import type { GachaGame } from '../types/gacha'
import { t } from '../i18n'
import { presetOf } from './presets'
import { clashes, uidProblem } from './accounts'

export interface AccountFields { server?: string; uid?: string; account?: string }

interface Props {
  /** The account being edited, or any account of the game when adding. */
  game: GachaGame
  adding: boolean
  accounts: GachaGame[]
  onSave: (fields: AccountFields) => void
  onClose: () => void
}

export default function GachaAccountModal({ game, adding, accounts, onSave, onClose }: Props) {
  const preset = presetOf(game)
  const [server, setServer] = useState(adding ? '' : game.server ?? '')
  const [uid, setUid] = useState(adding ? '' : game.uid ?? '')
  const [name, setName] = useState(adding ? '' : game.account ?? '')
  const problem = uidProblem(game, uid)
  const clash = clashes(accounts, adding ? undefined : game.id, server, uid)
  const typeUid = (v: string) => {
    setUid(v)
    const s = preset?.uid.serverOf?.(v.trim())
    if (s) setServer(s)
  }
  const ok = !problem && !clash && (!adding || !!server || !!uid.trim() || !!name.trim())

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel gacha-account-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{adding ? t('Add an account') : t('Account')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body arcade-new-form">
          {adding && <p className="hint">{t('Each account keeps its own pulls, roster and plan, for when you play on more than one server.')}</p>}
          <div className="field-group">
            <label>{t('Server')}</label>
            {preset ? (
              <select value={server} onChange={(e) => setServer(e.target.value)}>
                <option value="">{t('No server')}</option>
                {preset.servers.map((s) => <option key={s.id} value={s.id}>{t(s.name)}</option>)}
              </select>
            ) : (
              <input value={server} onChange={(e) => setServer(e.target.value)} placeholder={t('e.g. Global')} />
            )}
          </div>
          <div className="field-group">
            <label>{t('UID')}</label>
            <input value={uid} onChange={(e) => typeUid(e.target.value)} inputMode={preset ? 'numeric' : undefined} placeholder={t('Optional')} />
            {preset && <p className="hint">{t(preset.uid.hint)}</p>}
            {problem && <p className="gacha-import-error">{problem}</p>}
            {clash && <p className="gacha-import-error">{t('That account is already added.')}</p>}
          </div>
          <div className="field-group">
            <label>{t('Name (optional)')}</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('e.g. Main, Alt')} />
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" disabled={!ok} onClick={() => { onSave({ server: server || undefined, uid: uid.trim() || undefined, account: name.trim() || undefined }); onClose() }}>
            {adding ? t('Add') : t('Save')}
          </button>
        </div>
      </div>
    </div>
  )
}
