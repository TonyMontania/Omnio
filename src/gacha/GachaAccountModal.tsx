// Adds an account to a game, or edits the current one: its server, its
// id (each game names and writes it its own way; where its first digits
// say the server, it's picked from there), the friend code in games that
// have one apart from the id, the player level (up to the game's cap,
// if it has one), and an optional name. Each account keeps
// its own pulls, roster and plan.

import { useState } from 'react'
import type { GachaGame } from '../types/gacha'
import { t } from '../i18n'
import { presetOf } from './presets'
import { clashes, friendProblem, idIsNumber, idLabel, uidProblem } from './accounts'
import { clampPlayerLevel, playerLevelLabel } from './levels'

export interface AccountFields { server?: string; uid?: string; friendCode?: string; account?: string; playerLevel?: number }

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
  const [friendCode, setFriendCode] = useState(adding ? '' : game.friendCode ?? '')
  const [name, setName] = useState(adding ? '' : game.account ?? '')
  const [level, setLevel] = useState(adding || !game.playerLevel ? '' : String(game.playerLevel))
  const problem = uidProblem(game, uid)
  const friendIssue = friendProblem(game, friendCode)
  // Games of one's own: there's no telling, so both fields stay open.
  const friend = preset ? preset.friend : { label: 'Friend code', hint: '' }
  const clash = clashes(accounts, adding ? undefined : game.id, server, uid)
  const typeUid = (v: string) => {
    setUid(v)
    const s = preset?.uid.serverOf?.(v.trim())
    if (s) setServer(s)
  }
  const ok = !problem && !friendIssue && !clash && (!adding || !!server || !!uid.trim() || !!friendCode.trim() || !!name.trim())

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
            <label>{idLabel(game)}</label>
            <input value={uid} onChange={(e) => typeUid(e.target.value)} inputMode={idIsNumber(game) ? 'numeric' : undefined} placeholder={t('Optional')} />
            {preset && <p className="hint">{t(preset.uid.hint)}</p>}
            {problem && <p className="gacha-import-error">{problem}</p>}
            {clash && <p className="gacha-import-error">{t('That account is already added.')}</p>}
          </div>
          {friend && (
            <div className="field-group">
              <label>{t(friend.label)}</label>
              <input value={friendCode} onChange={(e) => setFriendCode(e.target.value)} placeholder={t('Optional')} />
              {friend.hint && <p className="hint">{t(friend.hint)}</p>}
              {friendIssue && <p className="gacha-import-error">{friendIssue}</p>}
            </div>
          )}
          <div className="field-group">
            <label>{t(playerLevelLabel(game))}</label>
            <input type="number" min={1} max={game.playerLevelMax} value={level} onChange={(e) => setLevel(e.target.value)} onBlur={() => setLevel((v) => String(clampPlayerLevel(game, v) ?? ''))} placeholder={t('Optional')} />
            <p className="hint">{game.playerLevelMax ? t('From 1 to {n}.', { n: game.playerLevelMax }) : t('No cap in this game.')}</p>
          </div>
          <div className="field-group">
            <label>{t('Name (optional)')}</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('e.g. Main, Alt')} />
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" disabled={!ok} onClick={() => { onSave({ server: server || undefined, uid: uid.trim() || undefined, friendCode: (friend && friendCode.trim()) || undefined, account: name.trim() || undefined, playerLevel: clampPlayerLevel(game, level) }); onClose() }}>
            {adding ? t('Add') : t('Save')}
          </button>
        </div>
      </div>
    </div>
  )
}
