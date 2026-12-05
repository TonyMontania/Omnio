import { useEffect, useRef, useState, type FormEvent } from 'react'
import { t } from '../i18n'
import { LockIcon } from '../icons'
import { checkPin, PIN_COOLDOWN_MS, PIN_TRIES, type PinLock } from '../utils/pinLock'

/**
 * Covers the app until the PIN is entered. Everything behind it stays
 * mounted (an open editor keeps its changes) but can't be reached.
 */
export default function LockScreen({ pin, onUnlock }: { pin: PinLock; onUnlock: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(0)
  const [waitUntil, setWaitUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [checking, setChecking] = useState(false)
  const [help, setHelp] = useState(false)

  // Nothing behind the lock can be focused, clicked or read aloud.
  useEffect(() => {
    const siblings = Array.from(rootRef.current?.parentElement?.children ?? []).filter((el) => el !== rootRef.current) as HTMLElement[]
    const before = siblings.map((el) => el.inert)
    siblings.forEach((el) => { el.inert = true })
    inputRef.current?.focus()
    return () => siblings.forEach((el, i) => { el.inert = before[i] })
  }, [])

  const waiting = waitUntil > now
  useEffect(() => {
    if (!waiting) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [waiting])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (waiting || checking || !value) return
    setChecking(true)
    const ok = await checkPin(value, pin)
    setChecking(false)
    if (ok) { onUnlock(); return }
    const tries = wrong + 1
    setWrong(tries)
    setValue('')
    if (tries % PIN_TRIES === 0) { setWaitUntil(Date.now() + PIN_COOLDOWN_MS); setNow(Date.now()) }
    inputRef.current?.focus()
  }

  const seconds = Math.ceil((waitUntil - now) / 1000)

  return (
    <div ref={rootRef} className="lock-screen" role="dialog" aria-modal="true" aria-labelledby="lock-title">
      <form className="lock-card" onSubmit={submit}>
        <span className="lock-icon"><LockIcon size={28} /></span>
        <h2 id="lock-title">{t('Omnio is locked')}</h2>
        <p className="lock-text">{t('Enter your PIN to continue.')}</p>
        <input
          ref={inputRef}
          className="lock-input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={8}
          aria-label={t('PIN')}
          value={value}
          disabled={waiting}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
        />
        <p className="lock-status" role="status">
          {waiting
            ? t('Too many tries. Try again in {n} s.', { n: seconds })
            : wrong > 0 ? t('That PIN isn\'t right.') : ''}
        </p>
        <button type="submit" className="primary-btn" disabled={waiting || checking || value.length < 4}>{checking ? t('Checking…') : t('Unlock')}</button>
        <button type="button" className="link-btn lock-help-btn" onClick={() => setHelp((h) => !h)}>{t('Forgot your PIN?')}</button>
        {help && (
          <p className="lock-text small">
            {t('Close Omnio, open the file')}{' '}<code>data/settings.json</code>{' '}{t('in the folder where Omnio keeps your library, delete the')}{' '}<code>"pinLock"</code>{' '}{t('entry and open Omnio again. Your library isn\'t touched.')}
          </p>
        )}
      </form>
    </div>
  )
}
