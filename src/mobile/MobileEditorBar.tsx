import { useState } from 'react'
import { t } from '../i18n'
import { ArrowLeftIcon, ChevronIcon, MoreVertIcon } from '../icons'

export interface MobileEditorAction {
  label: string
  onClick?: () => void
  danger?: boolean
  /** A second level, e.g. the libraries an item can move to. */
  options?: { label: string; onClick: () => void }[]
}

interface Props {
  title: string
  onBack: () => void
  onSave: () => void
  saveLabel?: string
  /** Secondary actions (delete, clear, move…) in the ⋮ menu. */
  actions?: MobileEditorAction[]
}

// Top bar every editor uses on phones, in place of the desktop header and
// footer: back to leave without saving, the title, Save, and the rest of
// the actions behind ⋮ — the layout Android apps use.
export default function MobileEditorBar({ title, onBack, onSave, saveLabel, actions = [] }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [submenu, setSubmenu] = useState<MobileEditorAction | null>(null)
  const close = () => { setMenuOpen(false); setSubmenu(null) }

  return (
    <header className="mobile-editor-bar">
      <button type="button" className="mobile-editor-icon" onClick={onBack} aria-label={t('Back')}><ArrowLeftIcon size={22} /></button>
      <h2>{title}</h2>
      {actions.length > 0 && (
        <button type="button" className="mobile-editor-icon" onClick={() => setMenuOpen((v) => !v)} aria-label={t('More')} aria-expanded={menuOpen}><MoreVertIcon size={22} /></button>
      )}
      <button type="button" className="mobile-editor-save" onClick={onSave}>{saveLabel ?? t('Save')}</button>
      {menuOpen && (
        <>
          <div className="mobile-sheet-backdrop" onClick={close} />
          <div className="mobile-sheet" role="menu">
            <div className="mobile-sheet-handle" />
            {submenu ? (
              <>
                <button type="button" className="mobile-sheet-row back" onClick={() => setSubmenu(null)}><ArrowLeftIcon size={18} />{submenu.label}</button>
                {submenu.options?.map((o) => (
                  <button key={o.label} type="button" role="menuitem" className="mobile-sheet-row" onClick={() => { close(); o.onClick() }}>{o.label}</button>
                ))}
              </>
            ) : actions.map((a) => (
              <button
                key={a.label}
                type="button"
                role="menuitem"
                className={a.danger ? 'mobile-sheet-row danger' : 'mobile-sheet-row'}
                onClick={() => { if (a.options) setSubmenu(a); else { close(); a.onClick?.() } }}
              >
                <span>{a.label}</span>
                {a.options && <ChevronIcon open={false} />}
              </button>
            ))}
          </div>
        </>
      )}
    </header>
  )
}
