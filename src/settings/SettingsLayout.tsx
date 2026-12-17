import { useState, type ReactNode } from 'react'
import { CheckIcon } from '../icons'
import { t } from '../i18n'

export function SettingsGroup({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="settings-group">
      <header className="settings-group-head">
        <h3 className="settings-group-title">{title}</h3>
        {description && <p className="settings-group-desc">{description}</p>}
      </header>
      {children}
    </section>
  )
}

interface RowProps {
  label: ReactNode
  hint?: ReactNode
  control?: ReactNode
  children?: ReactNode
}

export function SettingsRow({ label, hint, control, children }: RowProps) {
  return (
    <div className="settings-row">
      <div className="settings-row-text">
        <div className="settings-row-label">{label}</div>
        {hint && <p className="settings-row-hint">{hint}</p>}
      </div>
      {control && <div className="settings-row-control">{control}</div>}
      {children && <div className="settings-row-body">{children}</div>}
    </div>
  )
}

export function YesNo({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="yesno" role="group">
      <button type="button" className={value ? 'pill active' : 'pill'} aria-pressed={value} onClick={() => onChange(true)}>{t('Yes')}</button>
      <button type="button" className={!value ? 'pill active' : 'pill'} aria-pressed={!value} onClick={() => onChange(false)}>{t('No')}</button>
    </div>
  )
}

export function Choice<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="yesno" role="group">
      {options.map((o) => (
        <button key={o.value} type="button" className={value === o.value ? 'pill active' : 'pill'} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

export function SecretInput({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="secret-input">
      <input type={shown ? 'text' : 'password'} value={value} placeholder={placeholder} aria-label={label ?? placeholder} onChange={(e) => onChange(e.target.value)} spellCheck={false} autoComplete="off" />
      {value && <button type="button" className="ghost-btn" onClick={() => setShown((s) => !s)}>{shown ? t('Hide key') : t('Show key')}</button>}
    </div>
  )
}

export function ReadyBadge({ ready }: { ready: boolean }) {
  return ready
    ? <span className="ready-badge on"><CheckIcon size={12} />{t('Ready')}</span>
    : <span className="ready-badge">{t('Needs a key')}</span>
}
