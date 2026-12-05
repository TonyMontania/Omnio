import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { plural, t } from '../i18n'
import { checkPin, createPinLock, isValidPin } from '../utils/pinLock'
import { SettingsGroup, SettingsRow } from './SettingsLayout'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  setToast: (message: string) => void
}

const AFTER = [0, 1, 5, 15, 30, 60]
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 8)

export default function PinLockSettings({ settings, setSettings, setToast }: Props) {
  const lock = settings.pinLock
  const [mode, setMode] = useState<'idle' | 'set' | 'off'>('idle')
  const [current, setCurrent] = useState('')
  const [pin, setPin] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const reset = () => { setMode('idle'); setCurrent(''); setPin(''); setAgain(''); setError(null) }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError(null)
    if (lock && !(await checkPin(current, lock))) { setError(t('The current PIN isn\'t right.')); return }
    if (mode === 'off') {
      setSettings((s) => ({ ...s, pinLock: undefined }))
      setToast(t('PIN lock turned off'))
      reset()
      return
    }
    if (!isValidPin(pin)) { setError(t('Use 4 to 8 digits.')); return }
    if (pin !== again) { setError(t('The two PINs don\'t match.')); return }
    setBusy(true)
    const next = await createPinLock(pin)
    setBusy(false)
    setSettings((s) => ({ ...s, pinLock: next }))
    setToast(lock ? t('PIN changed') : t('PIN lock turned on'))
    reset()
  }

  const field = (label: string, value: string, set: (v: string) => void, autoFocus = false) => (
    <input type="password" inputMode="numeric" autoComplete="off" maxLength={8} aria-label={label} placeholder={label} value={value} autoFocus={autoFocus} onChange={(e) => set(digits(e.target.value))} />
  )

  return (
    <SettingsGroup title={t('PIN lock')}>
      <SettingsRow
        label={t('Ask for a PIN when Omnio opens')}
        hint={t('Keeps other people at this computer out of your library. Only a scrambled copy of the PIN is saved, and it isn\'t included in settings files or sent to your phone. It doesn\'t encrypt your files.')}
        control={mode === 'idle' && (lock
          ? <>
              <button type="button" className="secondary-btn" onClick={() => setMode('set')}>{t('Change PIN')}</button>
              <button type="button" className="ghost-btn" onClick={() => setMode('off')}>{t('Turn off')}</button>
            </>
          : <button type="button" className="secondary-btn" onClick={() => setMode('set')}>{t('Set a PIN')}</button>)}
      >
        {mode !== 'idle' && (
          <form onSubmit={submit}>
            <div className="settings-row-pair">
              {lock && field(t('Current PIN'), current, setCurrent, true)}
              {mode === 'set' && field(t('New PIN (4 to 8 digits)'), pin, setPin, !lock)}
              {mode === 'set' && field(t('Repeat the new PIN'), again, setAgain)}
            </div>
            {error && <p className="settings-row-note sync-error" role="alert">{error}</p>}
            <div className="settings-actions" style={{ marginTop: 10 }}>
              <button type="submit" className={mode === 'off' ? 'danger-btn' : 'primary-btn'} disabled={busy}>
                {mode === 'off' ? t('Turn off PIN lock') : t('Save PIN')}
              </button>
              <button type="button" className="ghost-btn" onClick={reset}>{t('Cancel')}</button>
            </div>
          </form>
        )}
      </SettingsRow>
      {lock && (
        <SettingsRow
          label={t('Lock again after')}
          hint={t('Omnio locks itself when it hasn\'t been used for this long, including while the computer sleeps. Ctrl+L locks it right away; you can change that key in Keyboard shortcuts.')}
          control={
            <select aria-label={t('Lock again after')} value={settings.pinLockAfter ?? 0} onChange={(e) => setSettings((s) => ({ ...s, pinLockAfter: Number(e.target.value) }))}>
              {AFTER.map((m) => <option key={m} value={m}>{m === 0 ? t('Only when it opens') : m === 60 ? t('1 hour') : plural(m, '{n} minute', '{n} minutes')}</option>)}
            </select>
          }
        />
      )}
    </SettingsGroup>
  )
}
